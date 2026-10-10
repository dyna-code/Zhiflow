import axios from 'axios';
import { NodeType } from '../types';

export const LLMNode: NodeType = {
  type: 'llm',
  name: '中国大模型',
  description: '调用中国大模型API（兼容OpenAI格式）',
  category: 'action',
  inputs: [
    {
      name: 'baseUrl',
      type: 'string',
      required: true,
      placeholder: 'https://api.deepseek.com/v1',
      description: 'API基础URL',
    },
    {
      name: 'apiKey',
      type: 'string',
      required: true,
      placeholder: 'sk-xxx',
      description: 'API密钥',
    },
    {
      name: 'model',
      type: 'string',
      required: true,
      default: 'deepseek-chat',
      placeholder: 'deepseek-chat',
      description: '模型名称',
    },
    {
      name: 'prompt',
      type: 'string',
      required: true,
      placeholder: '你好，请介绍一下你自己',
      description: '提示词',
    },
    {
      name: 'temperature',
      type: 'number',
      required: false,
      default: 0.7,
      placeholder: '0.7',
      description: '温度参数（0-2）',
    },
  ],
  outputs: [{ name: 'response', type: 'any' }],
  credentials: {
    type: 'llm',
    required: false,
  },
  async execute(node, input, context) {
    const baseUrl = node.data.baseUrl;
    const apiKey = node.data.apiKey;
    const model = node.data.model;
    const prompt = node.data.prompt;
    const temperature = parseFloat(node.data.temperature) || 0.7;

    if (!baseUrl || !apiKey || !model || !prompt) {
      throw new Error('API配置和提示词不能为空');
    }

    context.log(`调用大模型: ${model}`);

    const url = `${baseUrl}/chat/completions`;
    const body = {
      model,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature,
    };

    try {
      const response = await axios.post(url, body, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 60000,
      });

      const content = response.data.choices[0]?.message?.content || '';
      
      context.log('大模型响应成功');
      
      return {
        content,
        model: response.data.model,
        usage: response.data.usage,
        fullResponse: response.data,
      };
    } catch (error: any) {
      context.log(`大模型调用失败: ${error.message}`, 'error');
      throw error;
    }
  },
};
