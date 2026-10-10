import { NodeType } from '../types';

export const DelayNode: NodeType = {
  type: 'delay',
  name: '延迟等待',
  description: '延迟一段时间后继续',
  category: 'action',
  inputs: [
    {
      name: 'duration',
      type: 'number',
      required: true,
      default: 1000,
      placeholder: '1000',
      description: '延迟时间（毫秒）',
    },
  ],
  outputs: [{ name: 'output', type: 'any' }],
  async execute(node, input, context) {
    const duration = parseInt(node.data.duration) || 1000;

    context.log(`延迟 ${duration}ms`);

    await new Promise(resolve => setTimeout(resolve, duration));

    return input;
  },
};
