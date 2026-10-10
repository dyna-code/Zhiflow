import { NodeType } from '../types';

export const ManualTriggerNode: NodeType = {
  type: 'trigger-manual',
  name: '手动触发',
  description: '手动执行工作流',
  category: 'trigger',
  inputs: [],
  outputs: [{ name: 'output', type: 'any' }],
  async execute(node, input, context) {
    context.log('手动触发器执行');
    return input || {};
  },
};
