import { NodeType } from '../types';

export const SetFieldsNode: NodeType = {
  type: 'set-fields',
  name: '设置字段',
  description: '设置或修改数据字段',
  category: 'action',
  inputs: [
    {
      name: 'fields',
      type: 'json',
      required: true,
      placeholder: '{"name": "张三", "age": 25}',
      description: '要设置的字段（JSON格式）',
    },
    {
      name: 'merge',
      type: 'boolean',
      required: false,
      default: true,
      description: '是否合并到输入数据',
    },
  ],
  outputs: [{ name: 'output', type: 'any' }],
  async execute(node, input, context) {
    const fieldsStr = node.data.fields;
    const merge = node.data.merge !== false;

    if (!fieldsStr) {
      throw new Error('字段不能为空');
    }

    context.log('设置字段');

    try {
      const fields = JSON.parse(fieldsStr);

      if (merge) {
        return { ...input, ...fields };
      } else {
        return fields;
      }
    } catch (error: any) {
      context.log(`字段解析错误: ${error.message}`, 'error');
      throw new Error(`字段格式错误: ${error.message}`);
    }
  },
};
