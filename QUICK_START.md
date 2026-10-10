# 快速上手指南

## 5分钟快速开始

### 1. 启动服务

```bash
# 克隆仓库
git clone <repository-url>
cd liucheng-workflow

# 启动服务（需要Docker）
docker-compose up -d

# 查看日志确认启动成功
docker-compose logs -f backend
```

等待看到：
```
服务器运行在端口 3001
已注册 11 个节点类型
调度器已初始化
```

### 2. 访问界面

打开浏览器访问: http://localhost:5174

### 3. 创建第一个工作流

#### 步骤 1: 创建工作流
1. 点击左侧"新建工作流"按钮
2. 输入名称："测试工作流"

#### 步骤 2: 添加触发器节点
1. 从左侧节点库拖动"手动触发"到画布
2. 这是工作流的起点

#### 步骤 3: 添加设置字段节点
1. 拖动"设置字段"节点到画布
2. 点击该节点，在右侧属性面板配置：
   ```json
   {
     "message": "Hello from 流程工作流!",
     "timestamp": "2024-01-01"
   }
   ```
3. 连接"手动触发"到"设置字段"

#### 步骤 4: 保存并执行
1. 点击右上角"保存"按钮
2. 点击"执行"按钮
3. 查看"执行历史"标签页，可以看到执行结果

## 实用工作流示例

### 示例 1: 每日天气通知

**场景**: 每天早上8点获取天气并发送到企业微信

**节点流程**:
```
定时触发 (Cron: 0 8 * * *)
  ↓
HTTP请求 (获取天气API)
  ↓
企业微信通知
```

**配置步骤**:

1. **定时触发节点**
   - 类型: Cron触发
   - Cron表达式: `0 8 * * *` (每天8点)

2. **HTTP请求节点**
   - 方法: GET
   - URL: `https://api.openweathermap.org/data/2.5/weather?q=Beijing&appid=YOUR_KEY`
   - 头部: `{"Accept": "application/json"}`

3. **企业微信通知节点**
   - Webhook: `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=YOUR_KEY`
   - 消息类型: 文本
   - 内容: `今日天气：晴，温度25度`

### 示例 2: Webhook + AI智能回复

**场景**: 接收webhook请求，用AI生成回复并发送到钉钉

**节点流程**:
```
Webhook触发 (/webhook/ai-reply)
  ↓
JavaScript代码 (提取问题)
  ↓
中国大模型 (生成回答)
  ↓
钉钉通知 (发送回复)
```

**配置步骤**:

1. **Webhook触发节点**
   - 路径: `/webhook/ai-reply`
   
2. **JavaScript代码节点**
   ```javascript
   return {
     question: input.body.question || "默认问题"
   };
   ```

3. **中国大模型节点**
   - API基础URL: `https://api.deepseek.com/v1`
   - API密钥: `sk-xxx`
   - 模型: `deepseek-chat`
   - 提示词: `请回答以下问题：${input.question}`

4. **钉钉通知节点**
   - Webhook: `https://oapi.dingtalk.com/robot/send?access_token=YOUR_TOKEN`
   - 消息类型: Markdown
   - 标题: `AI回复`
   - 内容: 使用变量 `${input.content}`

**触发方式**:
```bash
curl -X POST http://localhost:3001/webhook/ai-reply \
  -H "Content-Type: application/json" \
  -d '{"question": "什么是工作流自动化？"}'
```

### 示例 3: 数据监控与条件告警

**场景**: 定期检查API，超过阈值发送高优先级通知，否则发送普通通知

**节点流程**:
```
定时触发 (每5分钟)
  ↓
HTTP请求 (检查API)
  ↓
JavaScript代码 (计算指标)
  ↓
条件分支 (value > 1000)
  ↓ true                    ↓ false
飞书紧急通知              企业微信普通通知
```

**配置步骤**:

1. **定时触发** - Cron: `*/5 * * * *` (每5分钟)

2. **HTTP请求**
   - URL: `https://api.example.com/metrics`

3. **JavaScript代码**
   ```javascript
   const value = input.data.count || 0;
   const status = value > 1000 ? "异常" : "正常";
   return { value, status };
   ```

4. **条件分支**
   - 条件: `input.value > 1000`

5. **飞书通知 (True分支)**
   - 消息类型: 文本
   - 内容: `🚨 异常！指标值: ${input.value}`

6. **企业微信通知 (False分支)**
   - 消息类型: 文本
   - 内容: `✅ 正常，指标值: ${input.value}`

### 示例 4: 数据采集与AI分析

**场景**: 采集多个API数据，用AI分析生成报告

**节点流程**:
```
手动触发
  ↓
HTTP请求 (API 1)
  ↓
设置字段 (保存数据1)
  ↓
HTTP请求 (API 2)
  ↓
设置字段 (合并数据)
  ↓
中国大模型 (生成报告)
  ↓
钉钉通知 (发送报告)
```

## 高级功能

### 1. 使用凭证管理

对于需要重复使用的API密钥：

1. 在UI中创建凭证
2. 输入名称和凭证数据（会被加密存储）
3. 在节点中选择该凭证

### 2. 调试工作流

查看执行详情：
1. 点击"执行历史"
2. 选择一个执行记录
3. 查看每个节点的输入/输出
4. 查看错误信息

### 3. 定时任务

Cron表达式示例：
- `0 8 * * *` - 每天8点
- `*/5 * * * *` - 每5分钟
- `0 0 * * 0` - 每周日午夜
- `0 9 * * 1-5` - 工作日早上9点

在线工具: https://crontab.guru/

### 4. Webhook触发

配置Webhook后，可以通过HTTP请求触发：

```bash
# POST请求
curl -X POST http://your-domain:3001/webhook/your-path \
  -H "Content-Type: application/json" \
  -d '{"key": "value"}'

# GET请求
curl http://your-domain:3001/webhook/your-path?param=value
```

数据会传递给第一个节点作为input。

## 常见问题

### Q: 如何在节点间传递数据？

A: 每个节点的返回值会作为下一个节点的`input`。例如：

```javascript
// 节点1返回
return { name: "Alice", age: 30 };

// 节点2可以访问
input.name  // "Alice"
input.age   // 30
```

### Q: 如何在JavaScript节点中使用输入数据？

A: 使用`input`对象访问上一个节点的输出：

```javascript
// 简单计算
return { result: input.value * 2 };

// 字符串处理
return { message: `Hello, ${input.name}!` };

// 复杂逻辑
if (input.score > 60) {
  return { passed: true, grade: "A" };
} else {
  return { passed: false, grade: "F" };
}
```

### Q: 如何配置条件分支？

A: IF节点的条件是JavaScript表达式：

```javascript
// 数值比较
input.value > 100

// 字符串比较
input.status === "success"

// 复杂条件
input.score >= 60 && input.attendance > 0.8

// 判断字段存在
input.data && input.data.count > 0
```

### Q: 支持哪些中国大模型？

A: 所有兼容OpenAI API格式的模型：

- **DeepSeek**: `https://api.deepseek.com/v1`
- **通义千问**: `https://dashscope.aliyuncs.com/compatible-mode/v1`
- **Moonshot (Kimi)**: `https://api.moonshot.cn/v1`
- **智谱AI**: `https://open.bigmodel.cn/api/paas/v4`

配置方法：
1. 选择"中国大模型"节点
2. 填入基础URL
3. 填入API密钥
4. 选择模型名称

### Q: 如何停止工作流？

A: 
1. 编辑工作流
2. 将"激活"状态设置为"否"
3. 保存

定时任务会自动停止。

### Q: 数据存储在哪里？

A: 所有数据存储在PostgreSQL数据库中：
- 工作流配置
- 执行历史
- 加密的凭证

数据卷位于: `postgres_data`（Docker volume）

### Q: 如何备份数据？

A: 
```bash
# 导出数据库
docker-compose exec postgres pg_dump -U postgres liucheng > backup.sql

# 恢复数据
docker-compose exec -T postgres psql -U postgres liucheng < backup.sql
```

## 故障排除

### 问题: 无法连接到数据库

**解决方案**:
```bash
# 检查PostgreSQL状态
docker-compose ps postgres

# 查看日志
docker-compose logs postgres

# 重启服务
docker-compose restart postgres
```

### 问题: 节点执行失败

**解决方案**:
1. 检查执行历史中的错误信息
2. 验证节点配置（URL、API密钥等）
3. 查看后端日志: `docker-compose logs backend`

### 问题: Webhook不工作

**解决方案**:
1. 确认工作流已激活
2. 检查Webhook路径是否正确
3. 测试：`curl -X POST http://localhost:3001/webhook/your-path`

## 生产部署

### 1. 修改配置

编辑 `docker-compose.yml`:

```yaml
environment:
  # 修改数据库密码
  POSTGRES_PASSWORD: your-strong-password
  
  # 修改加密密钥
  ENCRYPTION_KEY: your-secret-key-at-least-32-chars
```

### 2. 配置域名

如果使用域名访问，修改 `packages/frontend/nginx.conf`：

```nginx
server_name your-domain.com;
```

### 3. 添加HTTPS

使用Let's Encrypt或其他证书：

```yaml
# docker-compose.yml
services:
  nginx:
    ports:
      - "443:443"
    volumes:
      - ./ssl:/etc/nginx/ssl
```

### 4. 资源限制

```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M
```

## 获取帮助

- 查看 `README.md` - 完整文档
- 查看 `TECHNICAL_SUMMARY.md` - 技术细节
- 查看 `examples/` - 示例工作流

## 下一步

1. 尝试创建更复杂的工作流
2. 集成实际的API和服务
3. 配置定时任务
4. 探索条件分支和代码节点
5. 添加自定义节点（参考README中的"如何添加新节点"）

祝你使用愉快！🚀
