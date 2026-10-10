import React, { useCallback, useEffect, useState } from 'react';
import ReactFlow, {
  Node,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  MiniMap,
  NodeTypes,
  Panel,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useStore } from '../store';
import { updateWorkflow, executeWorkflow } from '../api';
import { CustomNode } from './CustomNode';
import { NodePanel } from './NodePanel';
import { NodePropertiesPanel } from './NodePropertiesPanel';
import { Play, Save } from 'lucide-react';

const nodeTypes: NodeTypes = {
  custom: CustomNode,
};

export const WorkflowEditor: React.FC = () => {
  const { currentWorkflow, setCurrentWorkflow, selectedNode, setSelectedNode } = useStore();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [saving, setSaving] = useState(false);
  const [executing, setExecuting] = useState(false);

  useEffect(() => {
    if (currentWorkflow) {
      const flowNodes = currentWorkflow.nodes.map(n => ({
        id: n.id,
        type: 'custom',
        position: n.position,
        data: { ...n.data, nodeType: n.type },
      }));
      setNodes(flowNodes);
      setEdges(currentWorkflow.edges);
    }
  }, [currentWorkflow?.id]);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges]
  );

  const handleSave = async () => {
    if (!currentWorkflow) return;
    
    setSaving(true);
    try {
      const workflowNodes = nodes.map(n => ({
        id: n.id,
        type: n.data.nodeType,
        position: n.position,
        data: n.data,
      }));

      const workflowEdges = edges.map(e => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle || undefined,
        targetHandle: e.targetHandle || undefined,
      }));

      const response = await updateWorkflow(currentWorkflow.id, {
        nodes: workflowNodes,
        edges: workflowEdges,
      });

      setCurrentWorkflow(response.data);
      alert('工作流已保存');
    } catch (error: any) {
      alert('保存失败: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleExecute = async () => {
    if (!currentWorkflow) return;

    setExecuting(true);
    try {
      const response = await executeWorkflow(currentWorkflow.id);
      alert(`工作流已开始执行\n执行ID: ${response.data.executionId}`);
    } catch (error: any) {
      alert('执行失败: ' + error.message);
    } finally {
      setExecuting(false);
    }
  };

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node.id);
  }, [setSelectedNode]);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  if (!currentWorkflow) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-700 mb-2">
            请选择或创建一个工作流
          </h2>
          <p className="text-gray-500">
            从左侧选择一个工作流开始编辑
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <NodePanel />
      
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
          
          <Panel position="top-right" className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2"
            >
              <Save size={16} />
              {saving ? '保存中...' : '保存'}
            </button>
            
            <button
              onClick={handleExecute}
              disabled={executing}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 flex items-center gap-2"
            >
              <Play size={16} />
              {executing ? '执行中...' : '执行'}
            </button>
          </Panel>
        </ReactFlow>
      </div>

      {selectedNode && <NodePropertiesPanel nodeId={selectedNode} />}
    </div>
  );
};
