import { NodeType } from '../types';

export const CodeNode: NodeType = {
  type: 'code',
  name: 'JavaScript代码',
  description: '使用JavaScript处理数据',
  category: 'logic',
  inputs: [
    {
      name: 'code',
      type: 'string',
      required: true,
      placeholder: 'return { result: input.value * 2 };',
      description: 'JavaScript代码（返回结果对象）',
    },
  ],
  outputs: [{ name: 'output', type: 'any' }],
  async execute(node, input, context) {
    const code = node.data.code;
    
    if (!code) {
      throw new Error('代码不能为空');
    }

    context.log('执行JavaScript代码');

    try {
      // 创建函数执行环境
      const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      const fn = new AsyncFunction('input', 'context', code);
      
      // 执行代码
      const result = await fn(input, {
        log: context.log,
      });

      return result || {};
    } catch (error: any) {
      context.log(`代码执行错误: ${error.message}`, 'error');
      throw new Error(`代码执行失败: ${error.message}`);
    }
  },
};
