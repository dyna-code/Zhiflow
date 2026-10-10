# 流程工作流 (Liucheng Workflow)

**中国版工作流自动化平台** - 一个自托管的、可视化的工作流自动化系统，专为中国市场设计。

## 功能特性

### 核心功能
- 🎨 **可视化工作流编辑器** - 基于浏览器的拖放式节点编辑器
- 🔄 **工作流执行引擎** - 支持顺序执行、条件分支等
- 📊 **执行历史** - 完整的执行记录，包含每个节点的输入输出
- 🔒 **加密凭证存储** - 安全存储API密钥等敏感信息
- 🐳 **Docker部署** - 一键启动，易于自托管

### 触发器
- ⚡ **手动触发** - 点击按钮立即执行
- ⏰ **定时触发** - Cron表达式定时执行
- 🔗 **Webhook触发** - HTTP请求触发工作流

### 核心节点
- 🌐 **HTTP请求** - 发送GET/POST/PUT/DELETE等请求
- 💻 **JavaScript代码** - 自定义代码处理数据
- 🔀 **条件分支** - IF/ELSE逻辑判断
- ✏️ **设置字段** - 添加或修改数据字段
- ⏱️ **延迟等待** - 延迟指定时间后继续

### 中国集成节点
- 💬 **企业微信群机器人** - 发送消息到企业微信群
- 📱 **钉钉群机器人** - 发送消息到钉钉群
- 🚀 **飞书群机器人** - 发送消息到飞书群
- 🤖 **中国大模型** - 支持DeepSeek、通义千问、Kimi、智谱等（OpenAI兼容格式）

## 快速开始

### 前置要求
- Docker 20.10+
- Docker Compose 2.0+

### 一键启动

```bash
# 克隆仓库
git clone <repository-url>
cd liucheng-workflow

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f
```

服务启动后，访问 http://localhost:5174 即可使用。

### 国内镜像加速（可选）

如果在中国大陆使用，建议配置镜像加速：

**NPM镜像**
```bash
# 在构建前设置淘宝镜像
npm config set registry https://registry.npmmirror.com
```

**Docker镜像**
```json
// /etc/docker/daemon.json
{
  "registry-mirrors": [
    "https://docker.mirrors.ustc.edu.cn",
    "https://hub-mirror.c.163.com"
  ]
}
```

## 开发指南

### 本地开发

```bash
# 安装依赖
npm install

# 启动PostgreSQL
docker-compose up -d postgres

# 启动后端（开发模式）
npm run dev:backend

# 启动前端（开发模式）
npm run dev:frontend
```

前端: http://localhost:5174  
后端: http://localhost:3001

### 项目结构

```
liucheng-workflow/
├── packages/
│   ├── backend/              # 后端服务
│   │   ├── src/
│   │   │   ├── index.ts      # 服务入口
│   │   │   ├── database.ts   # 数据库层
│   │   │   ├── executor.ts   # 工作流执行引擎
│   │   │   ├── scheduler.ts  # 定时调度器
│   │   │   ├── routes.ts     # API路由
│   │   │   ├── nodes/        # 节点实现
│   │   │   │   ├── registry.ts
│   │   │   │   ├── trigger-manual.ts
│   │   │   │   ├── trigger-webhook.ts
│   │   │   │   ├── http-request.ts
│   │   │   │   ├── code.ts
│   │   │   │   ├── if.ts
│   │   │   │   ├── set-fields.ts
│   │   │   │   ├── delay.ts
│   │   │   │   ├── wecom.ts
│   │   │   │   ├── dingtalk.ts
│   │   │   │   ├── feishu.ts
│   │   │   │   └── llm.ts
│   │   │   └── __tests__/    # 测试
│   │   └── package.json
│   └── frontend/             # 前端应用
│       ├── src/
│       │   ├── App.tsx       # 主应用
│       │   ├── api.ts        # API客户端
│       │   ├── store.ts      # 状态管理
│       │   └── components/   # React组件
│       │       ├── WorkflowEditor.tsx
│       │       ├── WorkflowList.tsx
│       │       ├── ExecutionList.tsx
│       │       ├── NodePanel.tsx
│       │       ├── NodePropertiesPanel.tsx
│       │       └── CustomNode.tsx
│       └── package.json
├── docker-compose.yml
└── README.md
```

### 技术栈

**后端**
- Node.js + TypeScript
- Express - Web框架
- PostgreSQL - 数据库
- node-cron - 定时任务
- crypto-js - 加密

**前端**
- React 18
- TypeScript
- React Flow - 可视化编辑器
- Zustand - 状态管理
- Tailwind CSS - 样式
- Vite - 构建工具

## 如何添加新节点

添加新节点类型非常简单，只需创建一个实现`NodeType`接口的对象：

### 1. 创建节点文件

在 `packages/backend/src/nodes/` 创建新文件，例如 `my-node.ts`:

```typescript
import { NodeType } from '../types';

export const MyNode: NodeType = {
  // 节点类型标识（唯一）
  type: 'my-node',
  
  // 显示名称（中文）
  name: '我的节点',
  
  // 描述
  description: '这是一个自定义节点',
  
  // 分类：trigger | action | logic
  category: 'action',
  
  // 输入参数定义
  inputs: [
    {
      name: 'param1',
      type: 'string',  // string | number | boolean | json | select
      required: true,
      placeholder: '请输入参数',
      description: '参数说明',
    },
  ],
  
  // 输出定义
  outputs: [
    { name: 'output', type: 'any' }
  ],
  
  // 执行函数
  async execute(node, input, context) {
    // node.data 包含节点配置
    const param1 = node.data.param1;
    
    // context.log() 记录日志
    context.log('执行我的节点');
    
    // context.getCredential() 获取凭证
    // const cred = await context.getCredential(node.credentials);
    
    // 返回结果（传递给下一个节点）
    return {
      result: `处理结果: ${param1}`,
    };
  },
};
```

### 2. 注册节点

在 `packages/backend/src/nodes/index.ts` 中注册：

```typescript
import { MyNode } from './my-node';

export function createNodeRegistry(): NodeRegistry {
  const registry = new NodeRegistry();
  
  // ... 其他节点
  registry.register(MyNode);
  
  return registry;
}
```

### 3. 重启服务

```bash
# 开发模式会自动重启
# 或者手动重启
docker-compose restart backend
```

### 节点类型说明

**输入类型**
- `string` - 文本输入
- `number` - 数字输入
- `boolean` - 复选框
- `json` - JSON文本框（多行）
- `select` - 下拉选择（需提供options）

**分支节点**
- IF节点通过 `sourceHandle` 实现分支
- 返回 `{ result: true/false }` 
- 连线时指定 `sourceHandle: 'true'` 或 `'false'`

**凭证支持**
- 定义 `credentials: { type: 'xxx', required: true }`
- 用户在UI中配置凭证
- 通过 `context.getCredential()` 获取解密后的数据

## 使用示例

### 示例1: 定时通知到企业微信

1. 创建工作流
2. 添加"手动触发"节点
3. 添加"企业微信群机器人"节点
4. 配置Webhook地址和消息内容
5. 连接节点
6. 保存并执行

### 示例2: Webhook + AI + 钉钉

1. 添加"Webhook触发"节点，设置路径 `/webhook/ai-notify`
2. 添加"中国大模型"节点
   - 配置DeepSeek API: `https://api.deepseek.com/v1`
   - 输入API密钥
   - 设置提示词：根据webhook数据生成摘要
3. 添加"钉钉群机器人"节点
   - 配置Webhook地址
   - 消息内容使用AI输出
4. 保存并激活工作流
5. 发送HTTP POST到 `http://localhost:3001/webhook/ai-notify`

### 示例3: 条件分支

1. 添加"手动触发"节点
2. 添加"HTTP请求"节点，获取数据
3. 添加"条件分支"节点
   - 条件: `input.data.value > 100`
4. 添加两个"设置字段"节点
   - True分支: 设置 `{"level": "high"}`
   - False分支: 设置 `{"level": "low"}`
5. 分别连接到不同的通知节点

## API文档

### 工作流管理

```bash
# 获取所有工作流
GET /api/workflows

# 获取单个工作流
GET /api/workflows/:id

# 创建工作流
POST /api/workflows
{
  "name": "工作流名称",
  "description": "描述"
}

# 更新工作流
PUT /api/workflows/:id
{
  "name": "新名称",
  "nodes": [...],
  "edges": [...],
  "active": true
}

# 删除工作流
DELETE /api/workflows/:id

# 手动执行
POST /api/workflows/:id/execute
{
  "data": { ... }
}
```

### 执行历史

```bash
# 获取执行记录
GET /api/executions?workflowId=xxx

# 获取单个执行详情
GET /api/executions/:id
```

### 节点类型

```bash
# 获取所有节点类型
GET /api/node-types
```

## 测试

```bash
# 运行所有测试
npm test

# 运行后端测试
npm run test --workspace=packages/backend

# 覆盖率报告
npm run test -- --coverage
```

测试覆盖：
- 执行引擎测试（线性工作流、条件分支）
- 核心节点测试（SetFields、Code、IF、Delay）

## 环境变量

### 后端环境变量

```bash
# 服务端口
PORT=3001

# 数据库配置
DB_HOST=postgres
DB_PORT=5432
DB_NAME=liucheng
DB_USER=postgres
DB_PASSWORD=postgres

# 加密密钥（生产环境必须修改）
ENCRYPTION_KEY=your-secret-encryption-key-change-in-production
```

## 生产部署建议

1. **修改加密密钥** - 在 `docker-compose.yml` 中设置强密钥
2. **配置域名** - 修改nginx配置，添加SSL证书
3. **数据备份** - 定期备份PostgreSQL数据卷
4. **资源限制** - 在docker-compose中添加资源限制
5. **日志管理** - 配置日志收集和轮转
6. **监控告警** - 添加健康检查和告警

## 安全注意事项

- 默认配置仅适用于测试环境
- 生产环境必须修改数据库密码和加密密钥
- 建议在内网使用或配置身份认证
- 定期更新依赖包
- 敏感凭证使用加密存储

## 路线图

- [ ] 用户认证和权限管理
- [ ] 更多中国服务集成（阿里云SMS、腾讯云等）
- [ ] 子工作流支持
- [ ] 错误重试和超时配置
- [ ] 工作流版本管理
- [ ] 导入/导出工作流
- [ ] 性能监控和统计

## 贡献

欢迎提交Issue和Pull Request！

## 开源协议

MIT License

## 致谢

本项目受 [n8n](https://n8n.io/) 启发，专为中国市场打造。

---

**流程工作流** - 让自动化更简单 🚀
