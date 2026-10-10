import ivm from 'isolated-vm';
import { NodeType } from '../types';

const TIMEOUT_MS = 5000; // 5 seconds
const MEMORY_LIMIT_MB = 128;

export const CodeSandboxedNode: NodeType = {
  type: 'code',
  name: 'JavaScript代码',
  description: '使用JavaScript处理数据（沙箱隔离）',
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

    context.log('执行JavaScript代码（沙箱隔离）');

    try {
      // Create isolated VM with memory limit
      const isolate = new ivm.Isolate({ memoryLimit: MEMORY_LIMIT_MB });
      const ctx = await isolate.createContext();

      // Create a safe copy of input data (serialize/deserialize to prevent reference leaks)
      const inputCopy = JSON.parse(JSON.stringify(input));
      await ctx.eval(`globalThis.input = ${JSON.stringify(inputCopy)}`);

      // Create a safe context object with limited methods
      await ctx.eval(`
        globalThis.context = {
          log: function(message) {
            // Logs are captured but don't expose system info
            globalThis.__logs = globalThis.__logs || [];
            globalThis.__logs.push(String(message));
          }
        };
        globalThis.__logs = [];
      `);

      // Compile and run user code
      const script = await isolate.compileScript(`
        (function() {
          ${code}
        })()
      `);

      const result = await script.run(ctx, { timeout: TIMEOUT_MS });

      // Get the logs
      const logs = await ctx.global.get('__logs');
      const logsArray = await logs.copy();
      
      // Log any captured logs
      if (logsArray && logsArray.length > 0) {
        for (const log of logsArray) {
          context.log(`[用户代码] ${log}`);
        }
      }

      // Dispose of the isolate
      isolate.dispose();

      // Return the result
      if (result && typeof result === 'object') {
        return await result.copy();
      } else if (result !== undefined) {
        return { result };
      } else {
        return {};
      }
    } catch (error: any) {
      context.log(`代码执行错误: ${error.message}`, 'error');
      
      // Check for timeout
      if (error.message && error.message.includes('timeout')) {
        throw new Error(`代码执行超时（超过${TIMEOUT_MS}ms）`);
      }
      
      // Check for memory limit
      if (error.message && error.message.includes('memory')) {
        throw new Error(`代码执行超出内存限制（${MEMORY_LIMIT_MB}MB）`);
      }
      
      throw new Error(`代码执行失败: ${error.message}`);
    }
  },
};
