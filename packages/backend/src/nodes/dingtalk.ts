import axios from 'axios';
import crypto from 'crypto';
import { NodeType } from '../types';

export const DingTalkNode: NodeType = {
  type: 'dingtalk',
  name: '钉钉群机器人',
  description: '发送消息到钉钉群',
  category: 'action',
  inputs: [
    {
      name: 'webhook',
      type: 'string',
      required: true,
      placeholder: 'https://oapi.dingtalk.com/robot/send?access_token=xxx',
      description: '群机器人Webhook地址',
    },
    {
      name: 'secret',
      type: 'string',
      required: false,
      placeholder: 'SECxxxx',
      description: '签名密钥（可选）',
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
    {
      name: 'title',
      type: 'string',
      required: false,
      placeholder: '通知',
      description: 'Markdown标题（仅Markdown类型需要）',
    },
  ],
  outputs: [{ name: 'response', type: 'any' }],
  async execute(node, input, context) {
    let webhook = node.data.webhook;
    const secret = node.data.secret;
    const msgtype = node.data.msgtype || 'text';
    const content = node.data.content;
    const title = node.data.title || '通知';

    if (!webhook || !content) {
      throw new Error('Webhook地址和消息内容不能为空');
    }

    context.log('发送钉钉消息');

    // 如果有签名密钥，添加签名
    if (secret) {
      const timestamp = Date.now();
      const stringToSign = `${timestamp}\n${secret}`;
      const sign = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');
      
      webhook += `&timestamp=${timestamp}&sign=${encodeURIComponent(sign)}`;
    }

    let body: any;
    if (msgtype === 'markdown') {
      body = {
        msgtype: 'markdown',
        markdown: {
          title,
          text: content,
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
      
      context.log('钉钉消息发送成功');
      
      return {
        success: response.data.errcode === 0,
        ...response.data,
      };
    } catch (error: any) {
      context.log(`钉钉消息发送失败: ${error.message}`, 'error');
      throw error;
    }
  },
};
