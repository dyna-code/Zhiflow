import express, { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { Database } from './database';
import { WorkflowExecutor } from './executor';
import { NodeRegistry } from './nodes/registry';
import { Scheduler } from './scheduler';
import { encryptCredential } from './crypto';
import { Workflow, Credential } from './types';
import { authMiddleware, requireRole, AuthRequest } from './auth';

export function createRoutes(
  db: Database,
  executor: WorkflowExecutor,
  nodeRegistry: NodeRegistry,
  scheduler: Scheduler
): Router {
  const router = Router();

  // 获取所有节点类型
  router.get('/api/node-types', authMiddleware, async (req: Request, res: Response) => {
    try {
      const nodeTypes = nodeRegistry.getAllNodeTypes().map(nt => ({
        type: nt.type,
        name: nt.name,
        description: nt.description,
        icon: nt.icon,
        category: nt.category,
        inputs: nt.inputs,
        outputs: nt.outputs,
        credentials: nt.credentials,
      }));
      res.json(nodeTypes);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 工作流管理
  router.get('/api/workflows', authMiddleware, async (req: Request, res: Response) => {
    try {
      const workflows = await db.listWorkflows();
      res.json(workflows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  router.get('/api/workflows/:id', authMiddleware, async (req: Request, res: Response) => {
    try {
      const workflow = await db.getWorkflow(req.params.id);
      if (!workflow) {
        return res.status(404).json({ error: '工作流不存在' });
      }
      res.json(workflow);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  router.post('/api/workflows', authMiddleware, requireRole('admin', 'editor'), async (req: Request, res: Response) => {
    try {
      const workflow: Workflow = {
        id: uuidv4(),
        name: req.body.name || '新工作流',
        description: req.body.description,
        active: false,
        nodes: req.body.nodes || [],
        edges: req.body.edges || [],
        trigger: req.body.trigger,
        errorHandling: req.body.errorHandling,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await db.createWorkflow(workflow);
      res.json(workflow);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  router.put('/api/workflows/:id', authMiddleware, requireRole('admin', 'editor'), async (req: Request, res: Response) => {
    try {
      const workflow = await db.getWorkflow(req.params.id);
      if (!workflow) {
        return res.status(404).json({ error: '工作流不存在' });
      }

      const updates: Partial<Workflow> = {};
      
      if (req.body.name !== undefined) updates.name = req.body.name;
      if (req.body.description !== undefined) updates.description = req.body.description;
      if (req.body.nodes !== undefined) updates.nodes = req.body.nodes;
      if (req.body.edges !== undefined) updates.edges = req.body.edges;
      if (req.body.trigger !== undefined) updates.trigger = req.body.trigger;
      if (req.body.errorHandling !== undefined) updates.errorHandling = req.body.errorHandling;
      
      // 处理激活状态变更
      if (req.body.active !== undefined && req.body.active !== workflow.active) {
        updates.active = req.body.active;
        
        if (req.body.active && workflow.trigger?.type === 'cron') {
          scheduler.scheduleWorkflow(req.params.id, workflow.trigger.config.expression);
        } else if (!req.body.active) {
          scheduler.unscheduleWorkflow(req.params.id);
        }
      }

      // 处理webhook触发器的创建/删除
      if (req.body.trigger?.type === 'webhook' && req.body.active) {
        const path = req.body.trigger.config?.path || `/webhook/${req.params.id}`;
        await db.deleteWebhookTrigger(req.params.id);
        await db.createWebhookTrigger(uuidv4(), req.params.id, path);
        
        // Generate webhook secret if not provided
        if (req.body.webhookSecret !== undefined) {
          updates.webhookSecret = req.body.webhookSecret;
        } else if (!workflow.webhookSecret) {
          updates.webhookSecret = crypto.randomBytes(32).toString('hex');
        }
      } else if (workflow.trigger?.type === 'webhook' && !req.body.active) {
        await db.deleteWebhookTrigger(req.params.id);
      }

      await db.updateWorkflow(req.params.id, updates);
      
      const updated = await db.getWorkflow(req.params.id);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  router.delete('/api/workflows/:id', authMiddleware, requireRole('admin', 'editor'), async (req: Request, res: Response) => {
    try {
      scheduler.unscheduleWorkflow(req.params.id);
      await db.deleteWebhookTrigger(req.params.id);
      await db.deleteWorkflow(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 手动执行工作流
  router.post('/api/workflows/:id/execute', authMiddleware, requireRole('admin', 'editor'), async (req: Request, res: Response) => {
    try {
      const executionId = await executor.executeWorkflow(req.params.id, req.body.data);
      res.json({ executionId });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 执行历史
  router.get('/api/executions', authMiddleware, async (req: Request, res: Response) => {
    try {
      const workflowId = req.query.workflowId as string | undefined;
      const executions = await db.listExecutions(workflowId);
      res.json(executions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  router.get('/api/executions/:id', authMiddleware, async (req: Request, res: Response) => {
    try {
      const execution = await db.getExecution(req.params.id);
      if (!execution) {
        return res.status(404).json({ error: '执行记录不存在' });
      }
      res.json(execution);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 凭证管理
  router.get('/api/credentials', authMiddleware, async (req: Request, res: Response) => {
    try {
      const credentials = await db.listCredentials();
      res.json(credentials);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  router.post('/api/credentials', authMiddleware, requireRole('admin', 'editor'), async (req: Request, res: Response) => {
    try {
      const credential: Credential = {
        id: uuidv4(),
        name: req.body.name,
        type: req.body.type,
        data: encryptCredential(req.body.data),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await db.createCredential(credential);
      
      res.json({
        id: credential.id,
        name: credential.name,
        type: credential.type,
        createdAt: credential.createdAt,
        updatedAt: credential.updatedAt,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  router.delete('/api/credentials/:id', authMiddleware, requireRole('admin', 'editor'), async (req: Request, res: Response) => {
    try {
      await db.deleteCredential(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Webhook端点
  router.all('/webhook/*', async (req: Request, res: Response) => {
    try {
      const path = req.path;
      const webhook = await db.getWebhookByPath(path);
      
      if (!webhook) {
        return res.status(404).json({ error: 'Webhook不存在' });
      }

      // Check webhook secret if configured
      const workflow = await db.getWorkflow(webhook.workflowId);
      if (workflow?.webhookSecret) {
        const providedSecret = req.headers['x-webhook-secret'] || req.query.secret;
        if (providedSecret !== workflow.webhookSecret) {
          return res.status(401).json({ error: 'Webhook密钥无效' });
        }
      }

      const data = {
        method: req.method,
        headers: req.headers,
        query: req.query,
        body: req.body,
      };

      const executionId = await executor.executeWorkflow(webhook.workflowId, data);
      
      res.json({ 
        success: true,
        executionId,
        message: '工作流已触发',
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 健康检查
  router.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return router;
}
