FROM node:20-alpine as builder

# 可选：自定义 npm 镜像源
ARG NPM_REGISTRY=https://registry.npmjs.org

WORKDIR /app

# 复制package文件
COPY package*.json ./
COPY packages/frontend/package*.json ./packages/frontend/

# 安装依赖
RUN npm config set registry ${NPM_REGISTRY} && \
    npm install --workspace=packages/frontend

# 复制源代码
COPY packages/frontend ./packages/frontend

# 构建
WORKDIR /app/packages/frontend
RUN npm run build

# 生产镜像
FROM nginx:alpine

# 复制构建产物
COPY --from=builder /app/packages/frontend/dist /usr/share/nginx/html

# 复制nginx配置
COPY packages/frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
