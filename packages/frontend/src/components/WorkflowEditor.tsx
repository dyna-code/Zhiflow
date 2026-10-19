import React, { useCallback, useEffect, useState } from 'react';
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  MiniMap,
  NodeTypes,
  Panel,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { v4 as uuidv4 } from 'uuid';
import { useStore } from '../store';
import { updateWorkflow, executeWorkflow } from '../api';
import { CustomNode } from './CustomNode';
import { NodePanel } from './NodePanel';
import { NodePropertiesPanel } from './NodePropertiesPanel';
import { Play, Save, AlertTriangle, Trash2 } from 'lucide-react';

const nodeTypes: NodeTypes = {
  custom: CustomNode,
};

export const WorkflowEditor: React.FC = () => {
  const { currentWorkflow, setCurrentWorkflow, selectedNode, setSelectedNode } = useStore();
  const nodeTypeDefs = useStore(state => state.nodeTypes);
  const { screenToFlowPosition, deleteElements } = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null);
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

  // Drag & drop from the node palette onto the canvas
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const nodeType = event.dataTransfer.getData('application/reactflow');
      if (!nodeType) return;

      const nodeTypeData = nodeTypeDefs.find(nt => nt.type === nodeType);
      if (!nodeTypeData) return;

      // Convert screen coordinates to canvas coordinates (accounts for pan/zoom)
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode: Node = {
        id: uuidv4(),
        type: 'custom',
        position,
        data: {
          label: nodeTypeData.name,
          nodeType,
        },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [nodeTypeDefs, screenToFlowPosition, setNodes]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node.id);
  }, [setSelectedNode]);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setSelectedEdge(null);
  }, [setSelectedNode]);

  // Keep the side panels in sync when elements are removed (button or Backspace/Delete key)
  const onNodesDelete = useCallback((deleted: Node[]) => {
    if (selectedNode && deleted.some(n => n.id === selectedNode)) {
      setSelectedNode(null);
    }
  }, [selectedNode, setSelectedNode]);

  const onEdgesDelete = useCallback((deleted: Edge[]) => {
    setSelectedEdge(current =>
      current && deleted.some(e => e.id === current.id) ? null : current
    );
  }, []);

  const handleDeleteEdge = async () => {
    if (!selectedEdge) return;
    await deleteElements({ edges: [{ id: selectedEdge.id }] });
    setSelectedEdge(null);
  };

  const onEdgeClick = useCallback((_: React.MouseEvent, edge: Edge) => {
    setSelectedEdge(edge);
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
          onEdgeClick={onEdgeClick}
          onPaneClick={onPaneClick}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onNodesDelete={onNodesDelete}
          onEdgesDelete={onEdgesDelete}
          deleteKeyCode={['Backspace', 'Delete']}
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
      
      {selectedEdge && (
        <div className="w-80 bg-white border-l border-gray-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">连接属性</h3>
            <button
              onClick={() => setSelectedEdge(null)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              ×
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                来源节点
              </label>
              <div className="text-sm text-gray-600">
                {nodes.find(n => n.id === selectedEdge.source)?.data.label || selectedEdge.source}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                目标节点
              </label>
              <div className="text-sm text-gray-600">
                {nodes.find(n => n.id === selectedEdge.target)?.data.label || selectedEdge.target}
              </div>
            </div>
            
            <div className="pt-4 border-t border-gray-200">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={(selectedEdge.data as any)?.errorEdge || false}
                  onChange={(e) => {
                    setEdges((eds) =>
                      eds.map((edge) =>
                        edge.id === selectedEdge.id
                          ? { ...edge, data: { ...edge.data, errorEdge: e.target.checked }, style: e.target.checked ? { stroke: '#ef4444', strokeWidth: 2 } : {} }
                          : edge
                      )
                    );
                    setSelectedEdge({ ...selectedEdge, data: { ...selectedEdge.data, errorEdge: e.target.checked } });
                  }}
                  className="w-4 h-4 text-red-600"
                />
                <div>
                  <div className="text-sm font-medium text-gray-700 flex items-center gap-1">
                    <AlertTriangle size={16} className="text-red-500" />
                    错误边
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    节点失败时使用此路径
                  </div>
                </div>
              </label>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <button
                onClick={handleDeleteEdge}
                className="w-full px-4 py-2 flex items-center justify-center gap-2 text-red-600 border border-red-300 rounded hover:bg-red-50"
              >
                <Trash2 size={16} />
                删除连线
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
