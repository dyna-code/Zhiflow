import { create } from 'zustand';
import { NodeType, Workflow, WorkflowExecution, Credential } from './api';

interface AppState {
  // Node types
  nodeTypes: NodeType[];
  setNodeTypes: (types: NodeType[]) => void;

  // Workflows
  workflows: Workflow[];
  setWorkflows: (workflows: Workflow[]) => void;
  currentWorkflow: Workflow | null;
  setCurrentWorkflow: (workflow: Workflow | null) => void;

  // Executions
  executions: WorkflowExecution[];
  setExecutions: (executions: WorkflowExecution[]) => void;
  currentExecution: WorkflowExecution | null;
  setCurrentExecution: (execution: WorkflowExecution | null) => void;

  // Credentials
  credentials: Credential[];
  setCredentials: (credentials: Credential[]) => void;

  // UI state
  selectedNode: string | null;
  setSelectedNode: (nodeId: string | null) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  // Node types
  nodeTypes: [],
  setNodeTypes: (types) => set({ nodeTypes: types }),

  // Workflows
  workflows: [],
  setWorkflows: (workflows) => set({ workflows }),
  currentWorkflow: null,
  setCurrentWorkflow: (workflow) => set({ currentWorkflow: workflow }),

  // Executions
  executions: [],
  setExecutions: (executions) => set({ executions }),
  currentExecution: null,
  setCurrentExecution: (execution) => set({ currentExecution: execution }),

  // Credentials
  credentials: [],
  setCredentials: (credentials) => set({ credentials }),

  // UI state
  selectedNode: null,
  setSelectedNode: (nodeId) => set({ selectedNode: nodeId }),
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));
