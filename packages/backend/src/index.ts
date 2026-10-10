import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Database } from './database';
import { WorkflowExecutor } from './executor';
import { createNodeRegistry } from './nodes';
import { Scheduler } from './scheduler';
import { createRoutes } from './routes';
import { createAuthRoutes } from './auth-routes';

dotenv.config();

const PORT = process.env.PORT || 3001;

async function main() {
  console.log('启动流程工作流服务...');

  // 初始化数据库
  const db = new Database();
  await db.init();
  console.log('数据库已初始化');

  // 创建节点注册表
  const nodeRegistry = createNodeRegistry();
  console.log(`已注册 ${nodeRegistry.getAllNodeTypes().length} 个节点类型`);

  // 创建执行器
  const executor = new WorkflowExecutor(db, nodeRegistry);

  // 创建调度器
  const scheduler = new Scheduler(db, executor);
  await scheduler.init();
  console.log('调度器已初始化');

  // 创建Express应用
  const app = express();

  app.use(cors());
  app.use(express.json());

  // 注册认证路由（无需认证）
  app.use(createAuthRoutes(db));

  // 注册业务路由（需要认证）
  app.use(createRoutes(db, executor, nodeRegistry, scheduler));

  // 启动服务器
  app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`);
    console.log(`API地址: http://localhost:${PORT}/api`);
    console.log(`健康检查: http://localhost:${PORT}/api/health`);
  });

  // 优雅关闭
  process.on('SIGTERM', async () => {
    console.log('收到SIGTERM信号，正在关闭...');
    scheduler.stop();
    await db.close();
    process.exit(0);
  });
}

main().catch(error => {
  console.error('启动失败:', error);
  process.exit(1);
});
