import { NodeType } from '../types';

export const WebhookTriggerNode: NodeType = {
  type: 'trigger-webhook',
  name: 'Webhook触发',
  description: '通过HTTP请求触发工作流',
  category: 'trigger',
  inputs: [
    {
      name: 'path',
      type: 'string',
      required: true,
      placeholder: '/webhook/my-flow',
      description: 'Webhook路径',
    },
  ],
  outputs: [{ name: 'output', type: 'any' }],
  async execute(node, input, context) {
    context.log('Webhook触发器执行');
    return input;
  },
};
