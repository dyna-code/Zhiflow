import { v4 as uuidv4 } from 'uuid';
import { Database } from './database';
import { NodeRegistry } from './nodes/registry';
import { decryptCredential } from './crypto';
import {
  Workflow,
  WorkflowExecution,
  NodeExecution,
  ExecutionContext,
  WorkflowNode,
} from './types';

export class WorkflowExecutor {
  constructor(
    private db: Database,
    private nodeRegistry: NodeRegistry
  ) {}

  async executeWorkflow(workflowId: string, triggerData?: any): Promise<string> {
    const workflow = await this.db.getWorkflow(workflowId);
    if (!workflow) {
      throw new Error(`工作流 ${workflowId} 不存在`);
    }

    const executionId = uuidv4();
    const execution: WorkflowExecution = {
      id: executionId,
      workflowId,
      status: 'running',
      startedAt: new Date(),
      nodeExecutions: [],
    };

    await this.db.createExecution(execution);

    try {
      const triggerNode = this.findTriggerNode(workflow);
      if (!triggerNode) {
        throw new Error('未找到触发节点');
      }

      await this.executeNode(
        triggerNode,
        workflow,
        execution,
        triggerData || {}
      );

      execution.status = 'success';
      execution.finishedAt = new Date();
      await this.db.updateExecution(executionId, {
        status: 'success',
        finishedAt: new Date(),
        nodeExecutions: execution.nodeExecutions,
      });

      return executionId;
    } catch (error: any) {
      execution.status = 'error';
      execution.error = error.message;
      execution.finishedAt = new Date();
      
      await this.db.updateExecution(executionId, {
        status: 'error',
        error: error.message,
        finishedAt: new Date(),
        nodeExecutions: execution.nodeExecutions,
      });

      throw error;
    }
  }

  private findTriggerNode(workflow: Workflow): WorkflowNode | null {
    const targetNodeIds = new Set(workflow.edges.map(e => e.target));
    return workflow.nodes.find(node => !targetNodeIds.has(node.id)) || null;
  }

  private async executeNode(
    node: WorkflowNode,
    workflow: Workflow,
    execution: WorkflowExecution,
    input: any
  ): Promise<any> {
    const nodeExecution: NodeExecution = {
      nodeId: node.id,
      nodeName: node.data.label || node.type,
      status: 'running',
      startedAt: new Date(),
      input,
      retryAttempts: 0,
      retryHistory: [],
    };

    execution.nodeExecutions.push(nodeExecution);

    const nodeType = this.nodeRegistry.getNodeType(node.type);
    if (!nodeType) {
      throw new Error(`未知节点类型: ${node.type}`);
    }

    const context: ExecutionContext = {
      workflowId: workflow.id,
      executionId: execution.id,
      getCredential: async (credentialId: string) => {
        const cred = await this.db.getCredential(credentialId);
        if (!cred) throw new Error(`凭证 ${credentialId} 不存在`);
        return decryptCredential(cred.data);
      },
      log: (message: string, level = 'info') => {
        console.log(`[${level.toUpperCase()}] [${node.id}] ${message}`);
      },
    };

    // Execute with retry logic
    const retryConfig = node.data?.retry;
    const maxRetries = retryConfig?.enabled ? (retryConfig.count || 0) : 0;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          const delay = this.calculateBackoff(
            attempt,
            retryConfig?.backoff || 'fixed',
            retryConfig?.delay || 1000
          );
          context.log(`重试 ${attempt}/${maxRetries}，延迟 ${delay}ms`, 'warn');
          await this.sleep(delay);
        }

        const output = await nodeType.execute(node, input, context);

        nodeExecution.status = 'success';
        nodeExecution.output = output;
        nodeExecution.finishedAt = new Date();
        nodeExecution.retryAttempts = attempt;

        await this.db.updateExecution(execution.id, {
          nodeExecutions: execution.nodeExecutions,
        });

        // Find and execute next nodes (success path)
        const nextNodes = this.findNextNodes(node.id, workflow, output, false);
        for (const nextNode of nextNodes) {
          await this.executeNode(nextNode.node, workflow, execution, nextNode.input);
        }

        return output;
      } catch (error: any) {
        lastError = error;
        nodeExecution.retryHistory!.push({
          attempt: attempt + 1,
          error: error.message,
          timestamp: new Date(),
        });

        if (attempt < maxRetries) {
          await this.db.updateExecution(execution.id, {
            nodeExecutions: execution.nodeExecutions,
          });
        }
      }
    }

    // All retries failed
    nodeExecution.status = 'error';
    nodeExecution.error = lastError!.message;
    nodeExecution.finishedAt = new Date();
    nodeExecution.retryAttempts = maxRetries;

    await this.db.updateExecution(execution.id, {
      nodeExecutions: execution.nodeExecutions,
    });

    // Check for error path
    const errorNodes = this.findNextNodes(node.id, workflow, { error: lastError!.message }, true);
    if (errorNodes.length > 0) {
      context.log('执行错误分支', 'warn');
      for (const nextNode of errorNodes) {
        await this.executeNode(nextNode.node, workflow, execution, nextNode.input);
      }
      return { error: lastError!.message };
    }

    // Check workflow-level error handling
    if (workflow.errorHandling?.onError === 'continue') {
      context.log('工作流配置为继续执行，跳过此错误', 'warn');
      // Continue to next nodes even after error
      const nextNodes = this.findNextNodes(node.id, workflow, { error: lastError!.message }, false);
      for (const nextNode of nextNodes) {
        await this.executeNode(nextNode.node, workflow, execution, nextNode.input);
      }
      return { error: lastError!.message };
    }

    throw lastError!;
  }

  private calculateBackoff(attempt: number, backoff: 'fixed' | 'exponential', baseDelay: number): number {
    if (backoff === 'exponential') {
      return baseDelay * Math.pow(2, attempt - 1);
    }
    return baseDelay;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private findNextNodes(
    nodeId: string,
    workflow: Workflow,
    output: any,
    errorPath: boolean
  ): Array<{ node: WorkflowNode; input: any }> {
    const edges = workflow.edges.filter(e => {
      if (e.source !== nodeId) return false;
      // Filter by error path
      return errorPath ? (e.errorEdge === true) : !e.errorEdge;
    });

    const nextNodes: Array<{ node: WorkflowNode; input: any }> = [];

    for (const edge of edges) {
      const targetNode = workflow.nodes.find(n => n.id === edge.target);
      if (!targetNode) continue;

      // IF node special handling
      if (edge.sourceHandle && !errorPath) {
        if (edge.sourceHandle === 'true' && output.result === true) {
          nextNodes.push({ node: targetNode, input: output });
        } else if (edge.sourceHandle === 'false' && output.result === false) {
          nextNodes.push({ node: targetNode, input: output });
        }
      } else {
        nextNodes.push({ node: targetNode, input: output });
      }
    }

    return nextNodes;
  }
}
