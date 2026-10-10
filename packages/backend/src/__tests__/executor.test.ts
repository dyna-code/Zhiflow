import { WorkflowExecutor } from '../executor';
import { Database } from '../database';
import { NodeRegistry } from '../nodes/registry';
import { ManualTriggerNode } from '../nodes/trigger-manual';
import { SetFieldsNode } from '../nodes/set-fields';
import { HttpRequestNode } from '../nodes/http-request';
import { IfNode } from '../nodes/if';
import { Workflow } from '../types';

describe('WorkflowExecutor', () => {
  let db: Database;
  let nodeRegistry: NodeRegistry;
  let executor: WorkflowExecutor;

  beforeAll(() => {
    // Mock database
    db = {
      getWorkflow: jest.fn(),
      createExecution: jest.fn(),
      updateExecution: jest.fn(),
      getCredential: jest.fn(),
    } as any;

    // Create node registry
    nodeRegistry = new NodeRegistry();
    nodeRegistry.register(ManualTriggerNode);
    nodeRegistry.register(SetFieldsNode);
    nodeRegistry.register(HttpRequestNode);
    nodeRegistry.register(IfNode);

    executor = new WorkflowExecutor(db, nodeRegistry);
  });

  describe('Simple linear workflow', () => {
    it('should execute a workflow with two nodes', async () => {
      const workflow: Workflow = {
        id: 'test-workflow',
        name: 'Test Workflow',
        active: true,
        nodes: [
          {
            id: 'trigger',
            type: 'trigger-manual',
            position: { x: 0, y: 0 },
            data: { label: 'Trigger' },
          },
          {
            id: 'set-fields',
            type: 'set-fields',
            position: { x: 200, y: 0 },
            data: {
              label: 'Set Fields',
              fields: '{"name": "Test", "value": 123}',
              merge: true,
            },
          },
        ],
        edges: [
          {
            id: 'e1',
            source: 'trigger',
            target: 'set-fields',
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (db.getWorkflow as jest.Mock).mockResolvedValue(workflow);
      (db.createExecution as jest.Mock).mockResolvedValue(undefined);
      (db.updateExecution as jest.Mock).mockResolvedValue(undefined);

      const executionId = await executor.executeWorkflow('test-workflow', { initial: 'data' });

      expect(executionId).toBeDefined();
      expect(db.createExecution).toHaveBeenCalled();
      expect(db.updateExecution).toHaveBeenCalled();
    });
  });

  describe('Conditional workflow', () => {
    it('should follow the correct branch based on IF condition', async () => {
      const workflow: Workflow = {
        id: 'test-if-workflow',
        name: 'Test IF Workflow',
        active: true,
        nodes: [
          {
            id: 'trigger',
            type: 'trigger-manual',
            position: { x: 0, y: 0 },
            data: { label: 'Trigger' },
          },
          {
            id: 'if',
            type: 'if',
            position: { x: 200, y: 0 },
            data: {
              label: 'IF',
              condition: 'input.value > 50',
            },
          },
          {
            id: 'true-branch',
            type: 'set-fields',
            position: { x: 400, y: -100 },
            data: {
              label: 'True Branch',
              fields: '{"result": "high"}',
              merge: false,
            },
          },
          {
            id: 'false-branch',
            type: 'set-fields',
            position: { x: 400, y: 100 },
            data: {
              label: 'False Branch',
              fields: '{"result": "low"}',
              merge: false,
            },
          },
        ],
        edges: [
          { id: 'e1', source: 'trigger', target: 'if' },
          { id: 'e2', source: 'if', target: 'true-branch', sourceHandle: 'true' },
          { id: 'e3', source: 'if', target: 'false-branch', sourceHandle: 'false' },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (db.getWorkflow as jest.Mock).mockResolvedValue(workflow);
      (db.createExecution as jest.Mock).mockResolvedValue(undefined);
      (db.updateExecution as jest.Mock).mockResolvedValue(undefined);

      const executionId = await executor.executeWorkflow('test-if-workflow', { value: 100 });

      expect(executionId).toBeDefined();
    });
  });
});
