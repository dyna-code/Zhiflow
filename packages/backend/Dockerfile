FROM node:20-alpine

WORKDIR /app

# 复制package文件
COPY package*.json ./
COPY packages/backend/package*.json ./packages/backend/

# 安装依赖
RUN npm install --workspace=packages/backend

# 复制源代码
COPY packages/backend ./packages/backend

# 构建
WORKDIR /app/packages/backend
RUN npm run build

# 暴露端口
EXPOSE 3001

# 启动服务
CMD ["npm", "start"]
