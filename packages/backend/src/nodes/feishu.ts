import axios from 'axios';
import crypto from 'crypto';
import { NodeType } from '../types';

export const FeishuNode: NodeType = {
  type: 'feishu',
  name: '飞书群机器人',
  description: '发送消息到飞书群',
  category: 'action',
  inputs: [
    {
      name: 'webhook',
      type: 'string',
      required: true,
      placeholder: 'https://open.feishu.cn/open-apis/bot/v2/hook/xxx',
      description: '群机器人Webhook地址',
    },
    {
      name: 'secret',
      type: 'string',
      required: false,
      placeholder: 'xxx',
      description: '签名密钥（可选）',
    },
    {
      name: 'msg_type',
      type: 'select',
      required: true,
      default: 'text',
      options: [
        { label: '文本', value: 'text' },
        { label: '富文本', value: 'post' },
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
  async execute(node, input, context) {
    const webhook = node.data.webhook;
    const secret = node.data.secret;
    const msg_type = node.data.msg_type || 'text';
    const content = node.data.content;

    if (!webhook || !content) {
      throw new Error('Webhook地址和消息内容不能为空');
    }

    context.log('发送飞书消息');

    let body: any = {
      msg_type,
    };

    // 如果有签名密钥，添加签名
    if (secret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const stringToSign = `${timestamp}\n${secret}`;
      const sign = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');
      
      body.timestamp = timestamp.toString();
      body.sign = sign;
    }

    if (msg_type === 'text') {
      body.content = {
        text: content,
      };
    } else if (msg_type === 'post') {
      body.content = {
        post: {
          zh_cn: {
            title: '通知',
            content: [[
              {
                tag: 'text',
                text: content,
              },
            ]],
          },
        },
      };
    }

    try {
      const response = await axios.post(webhook, body);
      
      context.log('飞书消息发送成功');
      
      return {
        success: response.data.code === 0,
        ...response.data,
      };
    } catch (error: any) {
      context.log(`飞书消息发送失败: ${error.message}`, 'error');
      throw error;
    }
  },
};
