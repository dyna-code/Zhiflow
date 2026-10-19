import { NodeType } from '../types';

const TIMEOUT_MS = 5000; // 5 seconds
const MEMORY_LIMIT_MB = 128;

type IvmModule = typeof import('isolated-vm');

// isolated-vm is a native module that must be compiled on install. Load it lazily so
// the rest of the backend still starts if it is unavailable (e.g. no C++ build tools).
let ivmModule: IvmModule | null = null;
async function loadIvm(): Promise<IvmModule> {
  if (ivmModule) return ivmModule;
  try {
    const mod: any = await import('isolated-vm');
    ivmModule = (mod.default ?? mod) as IvmModule;
    return ivmModule;
  } catch (error: any) {
    throw new Error(
      `代码节点需要 isolated-vm（本机未安装或未编译成功）。` +
        `请安装 Python 和 Visual Studio C++ 构建工具后重新执行 npm rebuild isolated-vm。` +
        `原始错误: ${error.message}`
    );
  }
}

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

    const ivm = await loadIvm();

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

      // Compile and run user code - store result in global
      const script = await isolate.compileScript(`
        (function() {
          const __result = (function() {
            ${code}
          })();
          globalThis.__result = __result;
          return __result;
        })()
      `);

      await script.run(ctx, { timeout: TIMEOUT_MS });

      // Get the logs
      const logsRef = await ctx.global.get('__logs');
      const logsArray = await logsRef.copy();
      
      // Log any captured logs
      if (logsArray && logsArray.length > 0) {
        for (const log of logsArray) {
          context.log(`[用户代码] ${log}`);
        }
      }

      // Get the result from global scope
      const resultRef = await ctx.global.get('__result');
      let result;
      
      if (resultRef) {
        result = await resultRef.copy();
      }

      // Dispose of the isolate
      isolate.dispose();

      // Return the result
      if (result !== undefined && result !== null) {
        return result;
      } else {
        return {};
      }
    } catch (error: any) {
      context.log(`代码执行错误: ${error.message}`, 'error');
      
      // Check for timeout
      if (error.message && (error.message.includes('timeout') || error.message.includes('timed out'))) {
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
