import cron from 'node-cron';
import { Database } from './database';
import { WorkflowExecutor } from './executor';

export class Scheduler {
  private tasks: Map<string, cron.ScheduledTask> = new Map();

  constructor(
    private db: Database,
    private executor: WorkflowExecutor
  ) {}

  async init() {
    // 加载所有活动的定时工作流
    const workflows = await this.db.listWorkflows();
    
    for (const workflow of workflows) {
      if (workflow.active && workflow.trigger?.type === 'cron') {
        this.scheduleWorkflow(workflow.id, workflow.trigger.config.expression);
      }
    }
  }

  scheduleWorkflow(workflowId: string, cronExpression: string) {
    // 如果已经存在，先停止
    this.unscheduleWorkflow(workflowId);

    try {
      const task = cron.schedule(cronExpression, async () => {
        console.log(`定时执行工作流: ${workflowId}`);
        try {
          await this.executor.executeWorkflow(workflowId);
        } catch (error: any) {
          console.error(`定时工作流执行失败: ${error.message}`);
        }
      });

      this.tasks.set(workflowId, task);
      console.log(`已调度工作流 ${workflowId}: ${cronExpression}`);
    } catch (error: any) {
      console.error(`调度工作流失败 ${workflowId}: ${error.message}`);
    }
  }

  unscheduleWorkflow(workflowId: string) {
    const task = this.tasks.get(workflowId);
    if (task) {
      task.stop();
      this.tasks.delete(workflowId);
      console.log(`已取消调度工作流: ${workflowId}`);
    }
  }

  stop() {
    for (const [workflowId, task] of this.tasks) {
      task.stop();
    }
    this.tasks.clear();
  }
}
