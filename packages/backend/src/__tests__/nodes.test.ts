import { SetFieldsNode } from '../nodes/set-fields';
import { CodeNode } from '../nodes/code';
import { IfNode } from '../nodes/if';
import { DelayNode } from '../nodes/delay';
import { ExecutionContext, WorkflowNode } from '../types';

const mockContext: ExecutionContext = {
  workflowId: 'test',
  executionId: 'test-exec',
  getCredential: jest.fn(),
  log: jest.fn(),
};

describe('Node Tests', () => {
  describe('SetFieldsNode', () => {
    it('should merge fields with input data', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'set-fields',
        position: { x: 0, y: 0 },
        data: {
          fields: '{"name": "Alice", "age": 30}',
          merge: true,
        },
      };

      const input = { existing: 'data' };
      const result = await SetFieldsNode.execute(node, input, mockContext);

      expect(result).toEqual({
        existing: 'data',
        name: 'Alice',
        age: 30,
      });
    });

    it('should replace input data when merge is false', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'set-fields',
        position: { x: 0, y: 0 },
        data: {
          fields: '{"name": "Bob"}',
          merge: false,
        },
      };

      const input = { existing: 'data' };
      const result = await SetFieldsNode.execute(node, input, mockContext);

      expect(result).toEqual({ name: 'Bob' });
    });
  });

  describe('CodeNode', () => {
    it('should execute JavaScript code', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: 'return { doubled: input.value * 2 };',
        },
      };

      const input = { value: 21 };
      const result = await CodeNode.execute(node, input, mockContext);

      expect(result).toEqual({ doubled: 42 });
    });

    it('should handle async code', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'code',
        position: { x: 0, y: 0 },
        data: {
          code: `
            await new Promise(resolve => setTimeout(resolve, 10));
            return { done: true };
          `,
        },
      };

      const input = {};
      const result = await CodeNode.execute(node, input, mockContext);

      expect(result).toEqual({ done: true });
    });
  });

  describe('IfNode', () => {
    it('should return true when condition is met', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'if',
        position: { x: 0, y: 0 },
        data: {
          condition: 'input.score >= 60',
        },
      };

      const input = { score: 85 };
      const result = await IfNode.execute(node, input, mockContext);

      expect(result.result).toBe(true);
      expect(result.input).toEqual(input);
    });

    it('should return false when condition is not met', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'if',
        position: { x: 0, y: 0 },
        data: {
          condition: 'input.score >= 60',
        },
      };

      const input = { score: 45 };
      const result = await IfNode.execute(node, input, mockContext);

      expect(result.result).toBe(false);
      expect(result.input).toEqual(input);
    });
  });

  describe('DelayNode', () => {
    it('should delay execution', async () => {
      const node: WorkflowNode = {
        id: 'test',
        type: 'delay',
        position: { x: 0, y: 0 },
        data: {
          duration: '50',
        },
      };

      const input = { data: 'test' };
      const start = Date.now();
      const result = await DelayNode.execute(node, input, mockContext);
      const elapsed = Date.now() - start;

      expect(result).toEqual(input);
      expect(elapsed).toBeGreaterThanOrEqual(45);
    });
  });
});
