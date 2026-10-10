import { Pool } from 'pg';
import { Workflow, WorkflowExecution, Credential, NodeExecution } from './types';

export class Database {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'liucheng',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
    });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS workflows (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        active BOOLEAN DEFAULT false,
        nodes JSONB NOT NULL,
        edges JSONB NOT NULL,
        trigger JSONB,
        webhook_secret VARCHAR(255),
        error_handling JSONB,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS executions (
        id VARCHAR(255) PRIMARY KEY,
        workflow_id VARCHAR(255) REFERENCES workflows(id) ON DELETE CASCADE,
        status VARCHAR(50) NOT NULL,
        started_at TIMESTAMP NOT NULL,
        finished_at TIMESTAMP,
        error TEXT,
        node_executions JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS credentials (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) NOT NULL,
        data TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS webhook_triggers (
        id VARCHAR(255) PRIMARY KEY,
        workflow_id VARCHAR(255) REFERENCES workflows(id) ON DELETE CASCADE,
        path VARCHAR(255) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Add error_handling column if it doesn't exist (migration)
    await this.pool.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name='workflows' AND column_name='error_handling'
        ) THEN
          ALTER TABLE workflows ADD COLUMN error_handling JSONB;
        END IF;
      END $$;
    `);
  }

  // Workflows
  async createWorkflow(workflow: Workflow): Promise<void> {
    await this.pool.query(
      `INSERT INTO workflows (id, name, description, active, nodes, edges, trigger, webhook_secret, error_handling, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        workflow.id,
        workflow.name,
        workflow.description,
        workflow.active,
        JSON.stringify(workflow.nodes),
        JSON.stringify(workflow.edges),
        JSON.stringify(workflow.trigger),
        workflow.webhookSecret,
        JSON.stringify(workflow.errorHandling),
        workflow.createdAt,
        workflow.updatedAt,
      ]
    );
  }

  async getWorkflow(id: string): Promise<Workflow | null> {
    const result = await this.pool.query(
      'SELECT * FROM workflows WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) return null;
    return this.mapWorkflow(result.rows[0]);
  }

  async listWorkflows(): Promise<Workflow[]> {
    const result = await this.pool.query(
      'SELECT * FROM workflows ORDER BY created_at DESC'
    );
    return result.rows.map(this.mapWorkflow);
  }

  async updateWorkflow(id: string, updates: Partial<Workflow>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(updates.description);
    }
    if (updates.active !== undefined) {
      fields.push(`active = $${paramIndex++}`);
      values.push(updates.active);
    }
    if (updates.nodes !== undefined) {
      fields.push(`nodes = $${paramIndex++}`);
      values.push(JSON.stringify(updates.nodes));
    }
    if (updates.edges !== undefined) {
      fields.push(`edges = $${paramIndex++}`);
      values.push(JSON.stringify(updates.edges));
    }
    if (updates.trigger !== undefined) {
      fields.push(`trigger = $${paramIndex++}`);
      values.push(JSON.stringify(updates.trigger));
    }
    if (updates.webhookSecret !== undefined) {
      fields.push(`webhook_secret = $${paramIndex++}`);
      values.push(updates.webhookSecret);
    }
    if (updates.errorHandling !== undefined) {
      fields.push(`error_handling = $${paramIndex++}`);
      values.push(JSON.stringify(updates.errorHandling));
    }

    fields.push(`updated_at = $${paramIndex++}`);
    values.push(new Date());

    values.push(id);

    await this.pool.query(
      `UPDATE workflows SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
      values
    );
  }

  async deleteWorkflow(id: string): Promise<void> {
    await this.pool.query('DELETE FROM workflows WHERE id = $1', [id]);
  }

  // Executions
  async createExecution(execution: WorkflowExecution): Promise<void> {
    await this.pool.query(
      `INSERT INTO executions (id, workflow_id, status, started_at, finished_at, error, node_executions)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        execution.id,
        execution.workflowId,
        execution.status,
        execution.startedAt,
        execution.finishedAt,
        execution.error,
        JSON.stringify(execution.nodeExecutions),
      ]
    );
  }

  async updateExecution(id: string, updates: Partial<WorkflowExecution>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      values.push(updates.status);
    }
    if (updates.finishedAt !== undefined) {
      fields.push(`finished_at = $${paramIndex++}`);
      values.push(updates.finishedAt);
    }
    if (updates.error !== undefined) {
      fields.push(`error = $${paramIndex++}`);
      values.push(updates.error);
    }
    if (updates.nodeExecutions !== undefined) {
      fields.push(`node_executions = $${paramIndex++}`);
      values.push(JSON.stringify(updates.nodeExecutions));
    }

    values.push(id);

    await this.pool.query(
      `UPDATE executions SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
      values
    );
  }

  async getExecution(id: string): Promise<WorkflowExecution | null> {
    const result = await this.pool.query(
      'SELECT * FROM executions WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) return null;
    return this.mapExecution(result.rows[0]);
  }

  async listExecutions(workflowId?: string): Promise<WorkflowExecution[]> {
    const query = workflowId
      ? 'SELECT * FROM executions WHERE workflow_id = $1 ORDER BY started_at DESC LIMIT 100'
      : 'SELECT * FROM executions ORDER BY started_at DESC LIMIT 100';
    
    const result = workflowId
      ? await this.pool.query(query, [workflowId])
      : await this.pool.query(query);
    
    return result.rows.map(this.mapExecution);
  }

  // Credentials
  async createCredential(credential: Credential): Promise<void> {
    await this.pool.query(
      `INSERT INTO credentials (id, name, type, data, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        credential.id,
        credential.name,
        credential.type,
        credential.data,
        credential.createdAt,
        credential.updatedAt,
      ]
    );
  }

  async getCredential(id: string): Promise<Credential | null> {
    const result = await this.pool.query(
      'SELECT * FROM credentials WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) return null;
    return this.mapCredential(result.rows[0]);
  }

  async listCredentials(): Promise<Omit<Credential, 'data'>[]> {
    const result = await this.pool.query(
      'SELECT id, name, type, created_at, updated_at FROM credentials ORDER BY created_at DESC'
    );
    return result.rows.map(row => ({
      id: row.id,
      name: row.name,
      type: row.type,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  async deleteCredential(id: string): Promise<void> {
    await this.pool.query('DELETE FROM credentials WHERE id = $1', [id]);
  }

  // Webhook triggers
  async createWebhookTrigger(id: string, workflowId: string, path: string): Promise<void> {
    await this.pool.query(
      'INSERT INTO webhook_triggers (id, workflow_id, path) VALUES ($1, $2, $3)',
      [id, workflowId, path]
    );
  }

  async getWebhookByPath(path: string): Promise<{ id: string; workflowId: string } | null> {
    const result = await this.pool.query(
      'SELECT id, workflow_id FROM webhook_triggers WHERE path = $1',
      [path]
    );
    if (result.rows.length === 0) return null;
    return { id: result.rows[0].id, workflowId: result.rows[0].workflow_id };
  }

  async deleteWebhookTrigger(workflowId: string): Promise<void> {
    await this.pool.query('DELETE FROM webhook_triggers WHERE workflow_id = $1', [workflowId]);
  }

  // Users
  async createUser(user: any): Promise<void> {
    await this.pool.query(
      `INSERT INTO users (id, username, password, role, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, user.username, user.password, user.role, user.createdAt, user.updatedAt]
    );
  }

  async getUserByUsername(username: string): Promise<any | null> {
    const result = await this.pool.query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );
    if (result.rows.length === 0) return null;
    return result.rows[0];
  }

  async getUserById(id: string): Promise<any | null> {
    const result = await this.pool.query(
      'SELECT id, username, role, created_at, updated_at FROM users WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) return null;
    return result.rows[0];
  }

  async listUsers(): Promise<any[]> {
    const result = await this.pool.query(
      'SELECT id, username, role, created_at, updated_at FROM users ORDER BY created_at DESC'
    );
    return result.rows;
  }

  async updateUser(id: string, updates: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.password !== undefined) {
      fields.push(`password = $${paramIndex++}`);
      values.push(updates.password);
    }
    if (updates.role !== undefined) {
      fields.push(`role = $${paramIndex++}`);
      values.push(updates.role);
    }

    fields.push(`updated_at = $${paramIndex++}`);
    values.push(new Date());

    values.push(id);

    await this.pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
      values
    );
  }

  async deleteUser(id: string): Promise<void> {
    await this.pool.query('DELETE FROM users WHERE id = $1', [id]);
  }

  async getUserCount(): Promise<number> {
    const result = await this.pool.query('SELECT COUNT(*) as count FROM users');
    return parseInt(result.rows[0].count);
  }

  // Mappers
  private mapWorkflow(row: any): Workflow {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      active: row.active,
      nodes: row.nodes,
      edges: row.edges,
      trigger: row.trigger,
      webhookSecret: row.webhook_secret,
      errorHandling: row.error_handling,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapExecution(row: any): WorkflowExecution {
    return {
      id: row.id,
      workflowId: row.workflow_id,
      status: row.status,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      error: row.error,
      nodeExecutions: row.node_executions,
    };
  }

  private mapCredential(row: any): Credential {
    return {
      id: row.id,
      name: row.name,
      type: row.type,
      data: row.data,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async close() {
    await this.pool.end();
  }
}
