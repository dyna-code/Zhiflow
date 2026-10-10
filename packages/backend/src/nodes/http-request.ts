import axios from 'axios';
import { NodeType } from '../types';

export const HttpRequestNode: NodeType = {
  type: 'http-request',
  name: 'HTTP请求',
  description: '发送HTTP请求',
  category: 'action',
  inputs: [
    {
      name: 'method',
      type: 'select',
      required: true,
      default: 'GET',
      options: [
        { label: 'GET', value: 'GET' },
        { label: 'POST', value: 'POST' },
        { label: 'PUT', value: 'PUT' },
        { label: 'DELETE', value: 'DELETE' },
        { label: 'PATCH', value: 'PATCH' },
      ],
      description: '请求方法',
    },
    {
      name: 'url',
      type: 'string',
      required: true,
      placeholder: 'https://api.example.com/data',
      description: '请求URL',
    },
    {
      name: 'headers',
      type: 'json',
      required: false,
      placeholder: '{"Content-Type": "application/json"}',
      description: '请求头（JSON格式）',
    },
    {
      name: 'body',
      type: 'json',
      required: false,
      placeholder: '{"key": "value"}',
      description: '请求体（JSON格式）',
    },
    {
      name: 'failOn4xx',
      type: 'boolean',
      required: false,
      default: true,
      description: '4xx状态码视为失败（触发重试/错误边）',
    },
    {
      name: 'failOn5xx',
      type: 'boolean',
      required: false,
      default: true,
      description: '5xx状态码视为失败（触发重试/错误边）',
    },
  ],
  outputs: [{ name: 'response', type: 'any' }],
  async execute(node, input, context) {
    const method = node.data.method || 'GET';
    const url = node.data.url;
    const headers = node.data.headers ? JSON.parse(node.data.headers) : {};
    const body = node.data.body ? JSON.parse(node.data.body) : undefined;
    const failOn4xx = node.data.failOn4xx !== false; // default true
    const failOn5xx = node.data.failOn5xx !== false; // default true

    context.log(`发送 ${method} 请求到 ${url}`);

    try {
      const response = await axios({
        method: method.toLowerCase(),
        url,
        headers,
        data: body,
        timeout: 30000,
        validateStatus: () => true, // Don't throw on any status, we'll handle it
      });

      const status = response.status;
      context.log(`收到响应，状态码: ${status}`);

      // Check if we should treat this as an error
      const isClientError = status >= 400 && status < 500;
      const isServerError = status >= 500 && status < 600;
      
      if ((isClientError && failOn4xx) || (isServerError && failOn5xx)) {
        throw new Error(`HTTP ${status}: ${response.statusText || 'Request failed'}`);
      }

      return {
        status: response.status,
        headers: response.headers,
        data: response.data,
      };
    } catch (error: any) {
      // Handle network errors, timeouts, etc.
      if (error.code === 'ECONNREFUSED') {
        context.log(`连接被拒绝: ${url}`, 'error');
        throw new Error(`连接失败: 无法连接到 ${url}`);
      }
      if (error.code === 'ETIMEDOUT' || error.message.includes('timeout')) {
        context.log(`请求超时: ${url}`, 'error');
        throw new Error(`请求超时（30秒）`);
      }
      
      context.log(`请求错误: ${error.message}`, 'error');
      throw error;
    }
  },
};
