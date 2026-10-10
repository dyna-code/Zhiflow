import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Add auth token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface NodeType {
  type: string;
  name: string;
  description: string;
  icon?: string;
  category: 'trigger' | 'action' | 'logic';
  inputs: NodeInput[];
  outputs: NodeOutput[];
  credentials?: {
    type: string;
    required: boolean;
  };
}

export interface NodeInput {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'json' | 'select';
  required?: boolean;
  default?: any;
  options?: { label: string; value: any }[];
  placeholder?: string;
  description?: string;
}

export interface NodeOutput {
  name: string;
  type: string;
}

export interface WorkflowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, any>;
  credentials?: string;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  active: boolean;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  trigger?: {
    type: 'manual' | 'cron' | 'webhook';
    config?: any;
  };
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: 'running' | 'success' | 'error' | 'waiting';
  startedAt: string;
  finishedAt?: string;
  error?: string;
  nodeExecutions: NodeExecution[];
}

export interface NodeExecution {
  nodeId: string;
  nodeName: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'skipped';
  startedAt?: string;
  finishedAt?: string;
  input?: any;
  output?: any;
  error?: string;
}

export interface Credential {
  id: string;
  name: string;
  type: string;
  createdAt: string;
  updatedAt: string;
}

// Node Types
export const getNodeTypes = () => api.get<NodeType[]>('/node-types');

// Workflows
export const getWorkflows = () => api.get<Workflow[]>('/workflows');
export const getWorkflow = (id: string) => api.get<Workflow>(`/workflows/${id}`);
export const createWorkflow = (data: Partial<Workflow>) => api.post<Workflow>('/workflows', data);
export const updateWorkflow = (id: string, data: Partial<Workflow>) => 
  api.put<Workflow>(`/workflows/${id}`, data);
export const deleteWorkflow = (id: string) => api.delete(`/workflows/${id}`);
export const executeWorkflow = (id: string, data?: any) => 
  api.post<{ executionId: string }>(`/workflows/${id}/execute`, { data });

// Executions
export const getExecutions = (workflowId?: string) => {
  const params = workflowId ? { workflowId } : {};
  return api.get<WorkflowExecution[]>('/executions', { params });
};
export const getExecution = (id: string) => api.get<WorkflowExecution>(`/executions/${id}`);

// Credentials
export const getCredentials = () => api.get<Credential[]>('/credentials');
export const createCredential = (data: { name: string; type: string; data: any }) => 
  api.post<Credential>('/credentials', data);
export const deleteCredential = (id: string) => api.delete(`/credentials/${id}`);

export default api;
