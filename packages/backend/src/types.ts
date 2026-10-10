// 核心类型定义

export interface WorkflowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, any>;
  credentials?: string; // credential ID
  retry?: {
    enabled: boolean;
    count: number;
    backoff: 'fixed' | 'exponential';
    delay: number; // milliseconds
  };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  errorEdge?: boolean; // true if this edge is for error routing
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
  webhookSecret?: string;
  errorHandling?: {
    onError: 'stop' | 'continue';
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: 'running' | 'success' | 'error' | 'waiting';
  startedAt: Date;
  finishedAt?: Date;
  error?: string;
  nodeExecutions: NodeExecution[];
}

export interface NodeExecution {
  nodeId: string;
  nodeName: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'skipped';
  startedAt?: Date;
  finishedAt?: Date;
  input?: any;
  output?: any;
  error?: string;
  retryAttempts?: number;
  retryHistory?: Array<{
    attempt: number;
    error: string;
    timestamp: Date;
  }>;
}

export interface Credential {
  id: string;
  name: string;
  type: string;
  data: string; // encrypted JSON
  createdAt: Date;
  updatedAt: Date;
}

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
  execute: (node: WorkflowNode, input: any, context: ExecutionContext) => Promise<any>;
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

export interface ExecutionContext {
  workflowId: string;
  executionId: string;
  getCredential: (credentialId: string) => Promise<any>;
  log: (message: string, level?: 'info' | 'warn' | 'error') => void;
}
