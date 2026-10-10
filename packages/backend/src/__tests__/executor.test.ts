import { WorkflowExecutor } from '../executor';
import { Database } from '../database';
import { Workflow, WorkflowNode, NodeType } from '../types';
import { NodeRegistry } from '../nodes/registry';

// Mock database
const mockDb = {
  createExecution: jest.fn().mockResolvedValue(undefined),
  updateExecution: jest.fn().mockResolvedValue(undefined),
  getWorkflow: jest.fn(),
  getCredential: jest.fn(),
} as any;

// Mock node registry
const mockNodeRegistry = new NodeRegistry();

// Mock nodes
const mockTriggerNode: NodeType = {
  type: 'trigger-manual',
  name: '手动触发',
  description: '手动触发',
  category: 'trigger',
  inputs: [],
  outputs: [],
  async execute() {
    return {};
  },
};

let executionCount = 0;
const mockHttpNode: NodeType = {
  type: 'http-request',
  name: 'HTTP请求',
  description: 'HTTP请求',
  category: 'action',
  inputs: [],
  outputs: [],
  async execute(node) {
    executionCount++;
    // Fail on first 2 attempts, succeed on 3rd
    if (executionCount <= 2) {
      throw new Error('HTTP 500: Internal Server Error');
    }
    return { success: true, attempt: executionCount };
  },
};

const mockAlwaysFailNode: NodeType = {
  type: 'http-always-fail',
  name: 'HTTP失败',
  description: 'HTTP失败',
  category: 'action',
  inputs: [],
  outputs: [],
  async execute() {
    throw new Error('HTTP 503: Service Unavailable');
  },
};

const mockSetFieldsNode: NodeType = {
  type: 'set-fields',
  name: '设置字段',
  description: '设置字段',
  category: 'action',
  inputs: [],
  outputs: [],
  async execute(node, input) {
    const fields = JSON.parse(node.data.fields || '{}');
    return { ...input, ...fields };
  },
};

mockNodeRegistry.register(mockTriggerNode);
mockNodeRegistry.register(mockHttpNode);
mockNodeRegistry.register(mockAlwaysFailNode);
mockNodeRegistry.register(mockSetFieldsNode);

describe('WorkflowExecutor', () => {
  let executor: WorkflowExecutor;

  beforeEach(() => {
    executor = new WorkflowExecutor(mockDb, mockNodeRegistry);
    executionCount = 0;
    jest.clearAllMocks();
    
    // Mock getWorkflow to return the workflow being tested
    mockDb.getWorkflow.mockImplementation((id: string) => {
      // This will be overridden in each test
      return Promise.resolve(null);
    });
  });

  describe('Retry with exponential backoff', () => {
    it('should retry failed node with exponential backoff and succeed', async () => {
      const workflow: Workflow = {
        id: 'test-wf-1',
        name: 'Retry Test',
        active: false,
        nodes: [
          {
            id: 'trigger',
            type: 'trigger-manual',
            position: { x: 0, y: 0 },
            data: { label: 'Trigger' },
          },
          {
            id: 'http',
            type: 'http-request',
            position: { x: 0, y: 100 },
            data: {
              label: 'HTTP with retry',
              retry: {
                enabled: true,
                count: 3,
                delay: 100,
                backoff: 'exponential',
              },
            },
          },
        ],
        edges: [{ id: 'e1', source: 'trigger', target: 'http' }],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.getWorkflow.mockResolvedValue(workflow);

      const startTime = Date.now();
      const executionId = await executor.executeWorkflow(workflow.id, {});
      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should have retried 2 times before succeeding
      expect(executionCount).toBe(3);

      // Check that delays were applied (exponential: 100ms, 200ms)
      // Total should be at least 300ms (100 + 200)
      expect(duration).toBeGreaterThanOrEqual(300);

      // Check execution was recorded with retry history
      const updateCalls = mockDb.updateExecution.mock.calls;
      expect(updateCalls.length).toBeGreaterThan(0);
      
      // Find the final execution state
      const finalCall = updateCalls[updateCalls.length - 1];
      const nodeExecutions = finalCall[1].nodeExecutions;
      const httpNode = nodeExecutions.find((n: any) => n.nodeId === 'http');
      
      expect(httpNode).toBeDefined();
      expect(httpNode.status).toBe('success');
      expect(httpNode.retryAttempts).toBe(2);
      expect(httpNode.retryHistory).toHaveLength(2);
      expect(httpNode.retryHistory[0].error).toBe('HTTP 500: Internal Server Error');
    }, 10000);

    it('should retry with fixed backoff', async () => {
      executionCount = 0;
      const workflow: Workflow = {
        id: 'test-wf-2',
        name: 'Fixed Backoff Test',
        active: false,
        nodes: [
          {
            id: 'trigger',
            type: 'trigger-manual',
            position: { x: 0, y: 0 },
            data: {},
          },
          {
            id: 'http',
            type: 'http-request',
            position: { x: 0, y: 100 },
            data: {
              retry: {
                enabled: true,
                count: 3,
                delay: 100,
                backoff: 'fixed',
              },
            },
          },
        ],
        edges: [{ id: 'e1', source: 'trigger', target: 'http' }],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.getWorkflow.mockResolvedValue(workflow);

      const startTime = Date.now();
      await executor.executeWorkflow(workflow.id, {});
      const endTime = Date.now();
      const duration = endTime - startTime;

      // Fixed delay: 100ms + 100ms = 200ms minimum
      expect(duration).toBeGreaterThanOrEqual(200);
      expect(duration).toBeLessThan(500); // Should not be exponential
    }, 10000);
  });

  describe('onError=continue', () => {
    it('should continue to next node after failure when onError=continue', async () => {
      const workflow: Workflow = {
        id: 'test-wf-3',
        name: 'onError Continue Test',
        active: false,
        errorHandling: { onError: 'continue' },
        nodes: [
          {
            id: 'trigger',
            type: 'trigger-manual',
            position: { x: 0, y: 0 },
            data: {},
          },
          {
            id: 'fail',
            type: 'http-always-fail',
            position: { x: 0, y: 100 },
            data: {},
          },
          {
            id: 'continue',
            type: 'set-fields',
            position: { x: 0, y: 200 },
            data: { fields: '{"continued": true}' },
          },
        ],
        edges: [
          { id: 'e1', source: 'trigger', target: 'fail' },
          { id: 'e2', source: 'fail', target: 'continue' },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.getWorkflow.mockResolvedValue(workflow);

      await executor.executeWorkflow(workflow.id, {});

      // Check execution
      const updateCalls = mockDb.updateExecution.mock.calls;
      const finalCall = updateCalls[updateCalls.length - 1];
      const nodeExecutions = finalCall[1].nodeExecutions;

      // Should have 3 node executions
      expect(nodeExecutions).toHaveLength(3);

      // Trigger should succeed
      const triggerNode = nodeExecutions.find((n: any) => n.nodeId === 'trigger');
      expect(triggerNode.status).toBe('success');

      // Fail node should have error
      const failNode = nodeExecutions.find((n: any) => n.nodeId === 'fail');
      expect(failNode.status).toBe('error');
      expect(failNode.error).toBe('HTTP 503: Service Unavailable');

      // Continue node should execute despite failure
      const continueNode = nodeExecutions.find((n: any) => n.nodeId === 'continue');
      expect(continueNode.status).toBe('success');
      expect(continueNode.output.continued).toBe(true);
    });

    it('should stop execution when onError=stop (default)', async () => {
      const workflow: Workflow = {
        id: 'test-wf-4',
        name: 'onError Stop Test',
        active: false,
        // No errorHandling means default to stop
        nodes: [
          {
            id: 'trigger',
            type: 'trigger-manual',
            position: { x: 0, y: 0 },
            data: {},
          },
          {
            id: 'fail',
            type: 'http-always-fail',
            position: { x: 0, y: 100 },
            data: {},
          },
          {
            id: 'should-not-run',
            type: 'set-fields',
            position: { x: 0, y: 200 },
            data: { fields: '{"ran": true}' },
          },
        ],
        edges: [
          { id: 'e1', source: 'trigger', target: 'fail' },
          { id: 'e2', source: 'fail', target: 'should-not-run' },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.getWorkflow.mockResolvedValue(workflow);

      await expect(executor.executeWorkflow(workflow.id, {})).rejects.toThrow();

      // Check that third node did not execute
      const updateCalls = mockDb.updateExecution.mock.calls;
      if (updateCalls.length === 0) return; // No updates if it threw immediately
      const finalCall = updateCalls[updateCalls.length - 1];
      const nodeExecutions = finalCall[1].nodeExecutions;

      // Should only have 2 node executions (trigger and fail)
      expect(nodeExecutions).toHaveLength(2);
      
      const thirdNode = nodeExecutions.find((n: any) => n.nodeId === 'should-not-run');
      expect(thirdNode).toBeUndefined();
    });
  });
});
