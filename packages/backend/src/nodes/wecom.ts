import axios from 'axios';
import { NodeType } from '../types';

export const WeComNode: NodeType = {
  type: 'wecom',
  name: '企业微信群机器人',
  description: '发送消息到企业微信群',
  category: 'action',
  inputs: [
    {
      name: 'webhook',
      type: 'string',
      required: true,
      placeholder: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxx',
      description: '群机器人Webhook地址',
    },
    {
      name: 'msgtype',
      type: 'select',
      required: true,
      default: 'text',
      options: [
        { label: '文本', value: 'text' },
        { label: 'Markdown', value: 'markdown' },
      ],
      description: '消息类型',
    },
    {
      name: 'content',
      type: 'string',
      required: true,
      placeholder: '这是一条测试消息',
      description: '消息内容',
    },
  ],
  outputs: [{ name: 'response', type: 'any' }],
  credentials: {
    type: 'wecom',
    required: false,
  },
  async execute(node, input, context) {
    const webhook = node.data.webhook;
    const msgtype = node.data.msgtype || 'text';
    const content = node.data.content;

    if (!webhook || !content) {
      throw new Error('Webhook地址和消息内容不能为空');
    }

    context.log('发送企业微信消息');

    let body: any;
    if (msgtype === 'markdown') {
      body = {
        msgtype: 'markdown',
        markdown: {
          content,
        },
      };
    } else {
      body = {
        msgtype: 'text',
        text: {
          content,
        },
      };
    }

    try {
      const response = await axios.post(webhook, body);
      
      context.log('企业微信消息发送成功');
      
      return {
        success: response.data.errcode === 0,
        ...response.data,
      };
    } catch (error: any) {
      context.log(`企业微信消息发送失败: ${error.message}`, 'error');
      throw error;
    }
  },
};
