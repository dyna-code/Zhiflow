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
      // 找到触发节点（没有输入边的节点）
      const triggerNode = this.findTriggerNode(workflow);
      if (!triggerNode) {
        throw new Error('未找到触发节点');
      }

      // 执行工作流
      const result = await this.executeNode(
        triggerNode,
        workflow,
        execution,
        triggerData || {}
      );

      // 更新执行状态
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
    };

    execution.nodeExecutions.push(nodeExecution);

    try {
      // 获取节点处理器
      const nodeType = this.nodeRegistry.getNodeType(node.type);
      if (!nodeType) {
        throw new Error(`未知节点类型: ${node.type}`);
      }

      // 创建执行上下文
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

      // 执行节点
      const output = await nodeType.execute(node, input, context);

      nodeExecution.status = 'success';
      nodeExecution.output = output;
      nodeExecution.finishedAt = new Date();

      // 更新数据库
      await this.db.updateExecution(execution.id, {
        nodeExecutions: execution.nodeExecutions,
      });

      // 找到下一个节点
      const nextNodes = this.findNextNodes(node.id, workflow, output);

      // 递归执行下一个节点
      for (const nextNode of nextNodes) {
        await this.executeNode(nextNode.node, workflow, execution, nextNode.input);
      }

      return output;
    } catch (error: any) {
      nodeExecution.status = 'error';
      nodeExecution.error = error.message;
      nodeExecution.finishedAt = new Date();

      await this.db.updateExecution(execution.id, {
        nodeExecutions: execution.nodeExecutions,
      });

      throw error;
    }
  }

  private findNextNodes(
    nodeId: string,
    workflow: Workflow,
    output: any
  ): Array<{ node: WorkflowNode; input: any }> {
    const edges = workflow.edges.filter(e => e.source === nodeId);
    const nextNodes: Array<{ node: WorkflowNode; input: any }> = [];

    for (const edge of edges) {
      const targetNode = workflow.nodes.find(n => n.id === edge.target);
      if (!targetNode) continue;

      // IF 节点有特殊处理
      if (edge.sourceHandle) {
        // sourceHandle 是 'true' 或 'false'，表示条件分支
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
