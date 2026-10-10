import { CodeSandboxedNode } from '../nodes/code-sandboxed';
import { ExecutionContext, WorkflowNode } from '../types';

const mockContext: ExecutionContext = {
  workflowId: 'test',
  executionId: 'test-exec',
  getCredential: jest.fn(),
  log: jest.fn(),
};

describe('Sandboxed Code Node Security', () => {
  describe('Escape attempt prevention', () => {
    it('should prevent access to require/import', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            try {
              const fs = require('fs');
              return { hacked: true };
            } catch (e) {
              return { error: e.message };
            }
          `,
        },
      };

      const result = await CodeSandboxedNode.execute(node, {}, mockContext);
      
      // Should fail to require
      expect(result.hacked).toBeUndefined();
      expect(result.error).toBeTruthy();
    });

    it('should prevent access to process', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            try {
              return { env: process.env };
            } catch (e) {
              return { error: 'blocked' };
            }
          `,
        },
      };

      const result = await CodeSandboxedNode.execute(node, {}, mockContext);
      
      // Should not have access to process.env
      expect(result.env).toBeUndefined();
      expect(result.error).toBe('blocked');
    });

    it('should prevent access to global/globalThis escape', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            try {
              globalThis.constructor.constructor('return process')().exit();
              return { hacked: true };
            } catch (e) {
              return { safe: true, error: e.message };
            }
          `,
        },
      };

      const result = await CodeSandboxedNode.execute(node, {}, mockContext);
      
      // Should not be able to hack via constructor
      expect(result.hacked).toBeUndefined();
      expect(result.safe).toBe(true);
    });

    it('should prevent file system access attempts', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            try {
              // Try to access fs via various methods
              const fs1 = require('fs');
              const fs2 = eval("require('fs')");
              return { hacked: true };
            } catch (e) {
              return { blocked: true };
            }
          `,
        },
      };

      const result = await CodeSandboxedNode.execute(node, {}, mockContext);
      
      expect(result.hacked).toBeUndefined();
      expect(result.blocked).toBe(true);
    });

    it('should prevent network access via http/https', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            try {
              const http = require('http');
              return { hacked: true };
            } catch (e) {
              return { blocked: true };
            }
          `,
        },
      };

      const result = await CodeSandboxedNode.execute(node, {}, mockContext);
      
      expect(result.hacked).toBeUndefined();
      expect(result.blocked).toBe(true);
    });
  });

  describe('Timeout enforcement', () => {
    it('should timeout infinite loops', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            while(true) {
              // Infinite loop
            }
            return { completed: true };
          `,
        },
      };

      await expect(
        CodeSandboxedNode.execute(node, {}, mockContext)
      ).rejects.toThrow(/超时/);
    }, 10000); // 10 second Jest timeout

    it('should timeout long-running operations', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            let sum = 0;
            for(let i = 0; i < 10000000000; i++) {
              sum += i;
            }
            return { sum };
          `,
        },
      };

      await expect(
        CodeSandboxedNode.execute(node, {}, mockContext)
      ).rejects.toThrow(/超时/);
    }, 10000); // 10 second Jest timeout
  });

  describe('Memory limit enforcement', () => {
    it('should prevent excessive memory allocation', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            const huge = [];
            for(let i = 0; i < 10000000; i++) {
              huge.push(new Array(1000).fill('x'));
            }
            return { size: huge.length };
          `,
        },
      };

      await expect(
        CodeSandboxedNode.execute(node, {}, mockContext)
      ).rejects.toThrow(/内存/);
    });
  });

  describe('Safe code execution', () => {
    it('should allow normal data processing', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            return { 
              doubled: input.value * 2,
              uppercase: input.name.toUpperCase()
            };
          `,
        },
      };

      const result = await CodeSandboxedNode.execute(
        node,
        { value: 21, name: 'test' },
        mockContext
      );
      
      expect(result.doubled).toBe(42);
      expect(result.uppercase).toBe('TEST');
    });

    it('should allow JSON manipulation', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            const data = input.items.map(item => ({
              ...item,
              processed: true
            }));
            return { data };
          `,
        },
      };

      const result = await CodeSandboxedNode.execute(
        node,
        { items: [{ id: 1 }, { id: 2 }] },
        mockContext
      );
      
      expect(result.data).toHaveLength(2);
      expect(result.data[0].processed).toBe(true);
    });

    it('should allow safe logging via context', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            context.log('Processing data');
            context.log('Value: ' + input.value);
            return { done: true };
          `,
        },
      };

      const result = await CodeSandboxedNode.execute(
        node,
        { value: 42 },
        mockContext
      );
      
      expect(result.done).toBe(true);
      // Context.log should have been called (check mockContext if needed)
    });
  });

  describe('Input isolation', () => {
    it('should not allow modifying input to affect parent scope', async () => {
      const input = { value: 100, nested: { count: 5 } };
      const inputCopy = JSON.parse(JSON.stringify(input));

      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            input.value = 999;
            input.nested.count = 999;
            return { modified: true };
          `,
        },
      };

      await CodeSandboxedNode.execute(node, input, mockContext);
      
      // Original input should be unchanged
      expect(input.value).toBe(inputCopy.value);
      expect(input.nested.count).toBe(inputCopy.nested.count);
    });
  });
});
