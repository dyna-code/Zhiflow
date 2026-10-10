import { NodeRegistry } from './registry';
import { ManualTriggerNode } from './trigger-manual';
import { WebhookTriggerNode } from './trigger-webhook';
import { HttpRequestNode } from './http-request';
import { CodeSandboxedNode } from './code-sandboxed';
import { IfNode } from './if';
import { SetFieldsNode } from './set-fields';
import { DelayNode } from './delay';
import { WeComNode } from './wecom';
import { DingTalkNode } from './dingtalk';
import { FeishuNode } from './feishu';
import { LLMNode } from './llm';

export function createNodeRegistry(): NodeRegistry {
  const registry = new NodeRegistry();

  // 触发器
  registry.register(ManualTriggerNode);
  registry.register(WebhookTriggerNode);

  // 核心动作
  registry.register(HttpRequestNode);
  registry.register(SetFieldsNode);
  registry.register(DelayNode);

  // 逻辑节点
  registry.register(CodeSandboxedNode);
  registry.register(IfNode);

  // 中国集成
  registry.register(WeComNode);
  registry.register(DingTalkNode);
  registry.register(FeishuNode);
  registry.register(LLMNode);

  return registry;
}

export { NodeRegistry };
