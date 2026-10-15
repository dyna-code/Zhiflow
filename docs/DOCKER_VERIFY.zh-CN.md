# Docker Compose 部署验证指南

本指南提供完整的 Docker Compose 部署步骤和验证流程。

## 前置要求

### 软件版本
- **Docker Engine**: ≥ 20.10.0
- **Docker Compose**: v2.x (使用 `docker compose` 命令，不是旧版 `docker-compose`)
- **可用端口**: 3001 (后端 API)、5174 (前端 Web)、5432 (PostgreSQL)

检查版本:
```bash
docker --version
docker compose version
```

### 中国大陆用户镜像加速

#### Docker Hub 镜像
使用您已知可用的镜像源（例如云服务商提供的加速器）。

编辑 `/etc/docker/daemon.json`:
```json
{
  "registry-mirrors": [
    "https://您的镜像源地址"
  ]
}
```

常见选项:
- 阿里云: https://[您的ID].mirror.aliyuncs.com
- 腾讯云: https://mirror.ccs.tencentyun.com
- 华为云: https://[您的ID].mirror.swr.myhuaweicloud.com

重启 Docker:
```bash
sudo systemctl restart docker
```

#### npm 镜像
在 docker compose 构建时指定（见下文 .env 配置）。

---

## 获取代码

### 步骤 1: 解压源代码包

源代码归档包含 `liucheng-workflow/` 前缀，会自动创建子目录:

```bash
# 解压源代码归档文件（自动创建 liucheng-workflow/ 目录）
tar -xzf liucheng-workflow-src.tar.gz

# 进入项目目录
cd liucheng-workflow
```

---

## 环境配置

### 步骤 2: 创建 .env 文件

**重要**: 必须设置所有环境变量，系统不提供默认值。

```bash
# 生成强随机密钥
POSTGRES_PASSWORD=$(openssl rand -base64 32)
ENCRYPTION_KEY=$(openssl rand -base64 32)
JWT_SECRET=$(openssl rand -base64 32)

# 创建 .env 文件
cat > .env << EOF
# 数据库配置
POSTGRES_DB=liucheng
POSTGRES_USER=postgres
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}

# 后端配置
ENCRYPTION_KEY=${ENCRYPTION_KEY}
JWT_SECRET=${JWT_SECRET}

# 可选：npm 镜像源（中国大陆用户可取消注释）
# NPM_REGISTRY=https://registry.npmmirror.com
EOF

# 保护 .env 文件权限
chmod 600 .env

# 验证文件内容
cat .env
```

**中国大陆用户**: 如需使用 npm 镜像加速构建，取消注释 `NPM_REGISTRY` 行:
```bash
# 启用 npm 镜像
sed -i 's/# NPM_REGISTRY=/NPM_REGISTRY=/' .env
```

**安全提示**: 
- `.env` 文件包含敏感信息，切勿提交到版本控制
- 生产环境应使用密钥管理系统（如 HashiCorp Vault、AWS Secrets Manager）

### 环境变量说明

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| `POSTGRES_DB` | 数据库名称 | `liucheng` |
| `POSTGRES_USER` | 数据库用户名 | `postgres` |
| `POSTGRES_PASSWORD` | 数据库密码（必须设置强密码） | 自动生成 |
| `ENCRYPTION_KEY` | 凭证加密密钥（32字节，用于AES加密） | 自动生成 |
| `JWT_SECRET` | JWT签名密钥（用于用户认证） | 自动生成 |
| `NPM_REGISTRY` | npm镜像源（可选，默认官方源） | `https://registry.npmmirror.com` |

---

## 启动服务

### 步骤 3: 构建并启动

```bash
# 后台启动所有服务（包括构建镜像）
docker compose up -d --build
```

构建过程约 3-5 分钟，取决于网络速度。

### 步骤 4: 健康检查

#### 检查容器状态
```bash
docker compose ps
```

预期输出（所有服务状态为 `Up` 或 `healthy`）:
```
NAME                           STATUS          PORTS
liucheng-workflow-backend-1    Up              0.0.0.0:3001->3001/tcp
liucheng-workflow-frontend-1   Up              0.0.0.0:5174->80/tcp
liucheng-workflow-postgres-1   Up (healthy)    0.0.0.0:5432->5432/tcp
```

#### 检查后端健康
```bash
# 方法 1: 检查 setup-needed 端点（无需认证）
curl -s http://localhost:3001/api/auth/setup-needed | jq .

# 预期输出:
# {"setupNeeded": true}  # 首次运行
```

#### 检查前端
```bash
# 获取前端首页（应返回 HTML）
curl -s http://localhost:5174/ | head -n 5

# 预期输出: <!doctype html> ...
```

---

## 首次运行设置

### 步骤 5: 创建管理员账户

1. 在浏览器打开: http://localhost:5174
2. 系统自动重定向到 `/setup` 设置页面
3. 填写管理员信息:
   - **用户名**: 自定义（例如: admin）
   - **密码**: 至少 8 个字符
   - **确认密码**: 重复输入密码
4. 点击"创建管理员账户"

**通过 API 创建（可选）**:
```bash
curl -X POST http://localhost:3001/api/auth/setup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "YourStrongPassword123"
  }' | jq .
```

### 步骤 6: 登录

1. 使用刚创建的管理员账户登录
2. 登录后进入工作流列表页面

**通过 API 登录（可选）**:
```bash
# 登录并获取 JWT token
TOKEN=$(curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "YourStrongPassword123"
  }' | jq -r '.token')

echo "Token: $TOKEN"

# 验证 token
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3001/api/auth/me | jq .
```

---

## 冒烟测试

### 步骤 7: 启动测试接收器

创建一个简单的 HTTP 接收器来接收工作流请求:

```bash
# 启动测试接收器容器（监听 8888 端口）
docker run -d --name test-receiver \
  --network liucheng-workflow_default \
  -p 8888:8888 \
  node:20-alpine sh -c '
const http = require("http");
http.createServer((req, res) => {
  let body = "";
  req.on("data", chunk => body += chunk);
  req.on("end", () => {
    console.log("[" + new Date().toISOString() + "]", req.method, req.url);
    console.log("Headers:", JSON.stringify(req.headers, null, 2));
    console.log("Body:", body);
    res.writeHead(200);
    res.end(JSON.stringify({received: true, timestamp: Date.now()}));
  });
}).listen(8888, () => console.log("Receiver listening on port 8888"));
'

# 检查接收器日志
docker logs -f test-receiver
```

### 步骤 8: 创建测试工作流

#### 通过 UI 创建（推荐）

1. 在浏览器中点击"创建工作流"
2. 添加节点:
   - **Webhook触发器**: 拖拽到画布
     - 触发路径: `/webhook/test-smoke`
   - **IF条件节点**: 条件 `input.score > 80`
   - **HTTP请求节点**: 
     - URL: `http://test-receiver:8888/webhook/test`
     - 方法: POST
     - 请求体 (JSON):
       ```json
       {
         "msgtype": "text",
         "text": {
           "content": "测试消息：分数为高"
         }
       }
       ```
3. 连接节点: Webhook → IF → HTTP请求
4. 保存并激活工作流

#### 通过 API 创建

```bash
# 创建工作流
WORKFLOW_ID=$(curl -X POST http://localhost:3001/api/workflows \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "冒烟测试工作流",
    "trigger": {
      "type": "webhook",
      "config": {"path": "/webhook/test-smoke"}
    },
    "nodes": [
      {
        "id": "webhook-1",
        "type": "trigger-webhook",
        "position": {"x": 100, "y": 50},
        "data": {"label": "Webhook触发"}
      },
      {
        "id": "if-1",
        "type": "if",
        "position": {"x": 100, "y": 150},
        "data": {
          "label": "分数判断",
          "condition": "input.score > 80"
        }
      },
      {
        "id": "http-1",
        "type": "http-request",
        "position": {"x": 100, "y": 250},
        "data": {
          "label": "发送企业微信消息",
          "url": "http://test-receiver:8888/webhook/test",
          "method": "POST",
          "headers": "{\"Content-Type\": \"application/json\"}",
          "body": "{\"msgtype\": \"text\", \"text\": {\"content\": \"测试消息：分数为高\"}}"
        }
      }
    ],
    "edges": [
      {"id": "e1", "source": "webhook-1", "target": "if-1"},
      {"id": "e2", "source": "if-1", "target": "http-1", "sourceHandle": "true"}
    ]
  }' | jq -r '.id')

echo "工作流 ID: $WORKFLOW_ID"

# 激活工作流
curl -X PUT "http://localhost:3001/api/workflows/$WORKFLOW_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "active": true,
    "trigger": {
      "type": "webhook",
      "config": {"path": "/webhook/test-smoke"}
    }
  }' | jq .

# 获取 webhook secret
WEBHOOK_SECRET=$(curl -s "http://localhost:3001/api/workflows/$WORKFLOW_ID" \
  -H "Authorization: Bearer $TOKEN" | jq -r '.webhookSecret')

echo "Webhook Secret: $WEBHOOK_SECRET"
```

### 步骤 9: 触发工作流

```bash
# 发送 webhook 请求（包含密钥）
EXECUTION_ID=$(curl -X POST "http://localhost:5174/webhook/test-smoke" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: $WEBHOOK_SECRET" \
  -d '{
    "score": 95,
    "user": "test-user"
  }' | jq -r '.executionId')

echo "执行 ID: $EXECUTION_ID"

# 等待执行完成
sleep 2

# 查看执行结果
curl -s "http://localhost:3001/api/executions/$EXECUTION_ID" \
  -H "Authorization: Bearer $TOKEN" | jq '{
    status: .status,
    nodes: [.nodeExecutions[] | {nodeName, status}]
  }'

# 预期输出:
# {
#   "status": "success",
#   "nodes": [
#     {"nodeName": "Webhook触发", "status": "success"},
#     {"nodeName": "分数判断", "status": "success"},
#     {"nodeName": "发送企业微信消息", "status": "success"}
#   ]
# }
```

#### 检查接收器日志
```bash
docker logs test-receiver --tail 20
```

预期看到 WeCom 格式的 JSON 消息被接收。

### 步骤 10: 在 UI 中验证

1. 在浏览器中点击"执行历史"
2. 找到刚才的执行记录
3. 点击查看详情
4. 确认所有节点状态为"成功"
5. 查看每个节点的输入/输出

---

## 数据持久化验证

### 步骤 11: 重启测试

```bash
# 重启所有服务（不删除卷）
docker compose restart

# 等待服务就绪
sleep 10

# 检查容器状态
docker compose ps

# 验证数据仍然存在
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "YourStrongPassword123"
  }' | jq .

# 应该能成功登录（数据未丢失）
```

---

## 故障排查

### 查看日志

#### 所有服务日志
```bash
# 实时查看所有服务日志
docker compose logs -f

# 查看最近 100 行
docker compose logs --tail=100
```

#### 单个服务日志
```bash
# 后端日志
docker compose logs -f backend

# 前端日志
docker compose logs -f frontend

# 数据库日志
docker compose logs -f postgres
```

#### 保存日志到文件
```bash
# 收集所有日志
docker compose logs --no-color > docker-logs-$(date +%Y%m%d-%H%M%S).txt

# 收集后端日志
docker compose logs backend --no-color > backend-logs.txt
```

### 常见问题

#### 1. 端口被占用
**错误**: `bind: address already in use`

**解决**:
```bash
# 查找占用端口的进程
sudo lsof -i :3001
sudo lsof -i :5174

# 停止占用进程或修改 docker-compose.yml 端口映射
# 例如将 "5174:80" 改为 "8080:80"
```

#### 2. .env 文件未加载
**错误**: `POSTGRES_PASSWORD must be set in .env`

**解决**:
```bash
# 确认 .env 文件在 docker-compose.yml 同一目录
ls -la .env

# 检查文件内容
cat .env

# 重新启动
docker compose down
docker compose up -d
```

#### 3. 数据库连接失败
**错误**: `connection to server ... failed`

**解决**:
```bash
# 检查 postgres 容器状态
docker compose ps postgres

# 查看数据库日志
docker compose logs postgres

# 确认数据库已就绪
docker compose exec postgres pg_isready -U postgres

# 重启数据库服务
docker compose restart postgres
```

#### 4. 前端无法连接后端
**错误**: 前端 API 请求失败

**解决**:
```bash
# 检查 nginx 配置
docker compose exec frontend cat /etc/nginx/conf.d/default.conf

# 检查后端是否可访问
docker compose exec frontend wget -O- http://backend:3001/api/auth/setup-needed

# 检查容器网络
docker network inspect liucheng-workflow_default
```

#### 5. 构建失败（npm 超时）
**错误**: `npm ERR! network timeout`

**解决**:
```bash
# 方法 1: 在 .env 中设置 npm 镜像源
echo "NPM_REGISTRY=https://registry.npmmirror.com" >> .env

# 重新构建
docker compose build --no-cache

# 方法 2: 临时使用镜像源构建
NPM_REGISTRY=https://registry.npmmirror.com docker compose build --no-cache
```

#### 6. 内存不足
**错误**: `Killed` 或构建失败

**解决**:
```bash
# 检查 Docker 可用内存
docker info | grep Memory

# 增加 Docker 内存限制（在 Docker Desktop 设置中）
# 建议: 至少 4GB

# 清理未使用的镜像和容器
docker system prune -a
```

---

## 清理与卸载

### 停止服务（保留数据）
```bash
docker compose down
```

### 完全清理（删除所有数据）
```bash
# ⚠️ 警告: 此操作将删除所有数据，包括数据库
docker compose down -v

# 清理测试接收器
docker rm -f test-receiver

# 清理镜像（可选）
docker rmi $(docker images 'liucheng-workflow*' -q)
```

---

## 生产环境建议

### 安全加固
1. **使用 HTTPS**: 在前端前放置反向代理（Nginx/Caddy）并配置 SSL 证书
2. **更改默认端口**: 不要暴露 5432（PostgreSQL）到公网
3. **防火墙规则**: 只允许必要的端口访问
4. **定期更新**: 及时更新 Docker 镜像和依赖包

### 数据备份
```bash
# 备份数据库
docker compose exec -T postgres pg_dump -U postgres liucheng > backup-$(date +%Y%m%d).sql

# 恢复数据库
docker compose exec -T postgres psql -U postgres liucheng < backup-20261015.sql
```

### 监控
```bash
# 查看资源使用
docker stats

# 查看容器健康状态
docker compose ps --format json | jq .
```

---

## 支持

如遇到问题，请提供以下信息:
1. Docker 版本: `docker --version`
2. Docker Compose 版本: `docker compose version`
3. 系统信息: `uname -a`
4. 完整日志: `docker compose logs > logs.txt`

---

## 附录

### 完整的环境变量清单

```bash
# .env 文件完整模板
POSTGRES_DB=liucheng
POSTGRES_USER=postgres
POSTGRES_PASSWORD=$(openssl rand -base64 32)
ENCRYPTION_KEY=$(openssl rand -base64 32)
JWT_SECRET=$(openssl rand -base64 32)

# 可选：npm 镜像源
# NPM_REGISTRY=https://registry.npmmirror.com
```

### 企业微信消息格式示例

```json
{
  "msgtype": "text",
  "text": {
    "content": "工作流执行通知\n状态: 成功\n时间: 2026-10-15 12:00:00"
  }
}
```

### 钉钉消息格式示例

```json
{
  "msgtype": "text",
  "text": {
    "content": "工作流执行通知\n状态: 成功"
  },
  "at": {
    "atMobiles": [],
    "isAtAll": false
  }
}
```

### 飞书消息格式示例

```json
{
  "msg_type": "text",
  "content": {
    "text": "工作流执行通知\n状态: 成功"
  }
}
```
