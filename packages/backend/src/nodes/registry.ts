import { NodeType } from '../types';

export class NodeRegistry {
  private nodes: Map<string, NodeType> = new Map();

  register(nodeType: NodeType) {
    this.nodes.set(nodeType.type, nodeType);
  }

  getNodeType(type: string): NodeType | undefined {
    return this.nodes.get(type);
  }

  getAllNodeTypes(): NodeType[] {
    return Array.from(this.nodes.values());
  }

  getNodeTypesByCategory(category: 'trigger' | 'action' | 'logic'): NodeType[] {
    return Array.from(this.nodes.values()).filter(n => n.category === category);
  }
}
