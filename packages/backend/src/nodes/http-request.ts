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
  ],
  outputs: [{ name: 'response', type: 'any' }],
  async execute(node, input, context) {
    const method = node.data.method || 'GET';
    const url = node.data.url;
    const headers = node.data.headers ? JSON.parse(node.data.headers) : {};
    const body = node.data.body ? JSON.parse(node.data.body) : undefined;

    context.log(`发送 ${method} 请求到 ${url}`);

    try {
      const response = await axios({
        method: method.toLowerCase(),
        url,
        headers,
        data: body,
        timeout: 30000,
      });

      context.log(`收到响应，状态码: ${response.status}`);

      return {
        status: response.status,
        headers: response.headers,
        data: response.data,
      };
    } catch (error: any) {
      if (error.response) {
        context.log(`请求失败，状态码: ${error.response.status}`, 'error');
        return {
          status: error.response.status,
          headers: error.response.headers,
          data: error.response.data,
          error: error.message,
        };
      }
      throw error;
    }
  },
};
