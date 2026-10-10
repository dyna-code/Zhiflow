import { NodeType } from '../types';

export const IfNode: NodeType = {
  type: 'if',
  name: '条件分支',
  description: '根据条件分支执行',
  category: 'logic',
  inputs: [
    {
      name: 'condition',
      type: 'string',
      required: true,
      placeholder: 'input.value > 100',
      description: '条件表达式（JavaScript）',
    },
  ],
  outputs: [
    { name: 'true', type: 'any' },
    { name: 'false', type: 'any' },
  ],
  async execute(node, input, context) {
    const condition = node.data.condition;
    
    if (!condition) {
      throw new Error('条件不能为空');
    }

    context.log(`评估条件: ${condition}`);

    try {
      // 创建函数执行环境
      const fn = new Function('input', `return ${condition};`);
      
      // 执行条件
      const result = fn(input);

      context.log(`条件结果: ${result ? '真' : '假'}`);

      return { result: Boolean(result), input };
    } catch (error: any) {
      context.log(`条件评估错误: ${error.message}`, 'error');
      throw new Error(`条件评估失败: ${error.message}`);
    }
  },
};
