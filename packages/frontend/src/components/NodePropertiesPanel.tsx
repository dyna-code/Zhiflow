import React from 'react';
import { useStore } from '../store';
import { useReactFlow } from 'reactflow';
import { X, Trash2 } from 'lucide-react';

interface Props {
  nodeId: string;
}

export const NodePropertiesPanel: React.FC<Props> = ({ nodeId }) => {
  const { setSelectedNode, nodeTypes } = useStore();
  const { getNode, setNodes, deleteElements } = useReactFlow();

  const handleDeleteNode = async () => {
    if (!confirm('确定要删除此节点吗？与它相连的连线也会被删除。')) return;
    // Also removes edges connected to this node
    await deleteElements({ nodes: [{ id: nodeId }] });
    setSelectedNode(null);
  };

  const node = getNode(nodeId);
  if (!node) return null;

  const nodeType = nodeTypes.find(nt => nt.type === node.data.nodeType);
  if (!nodeType) return null;

  const handleChange = (inputName: string, value: any) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, [inputName]: value } }
          : n
      )
    );
  };

  const renderInput = (input: any) => {
    const value = node.data[input.name] ?? input.default ?? '';

    switch (input.type) {
      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleChange(input.name, e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {input.options?.map((opt: any) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );

      case 'number':
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleChange(input.name, e.target.value)}
            placeholder={input.placeholder}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        );

      case 'boolean':
        return (
          <input
            type="checkbox"
            checked={value}
            onChange={(e) => handleChange(input.name, e.target.checked)}
            className="w-5 h-5"
          />
        );

      case 'json':
        return (
          <textarea
            value={value}
            onChange={(e) => handleChange(input.name, e.target.value)}
            placeholder={input.placeholder}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
          />
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleChange(input.name, e.target.value)}
            placeholder={input.placeholder}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        );
    }
  };

  return (
    <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto">
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">节点属性</h3>
          <button
            onClick={() => setSelectedNode(null)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-4 pb-4 border-b border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            节点名称
          </label>
          <input
            type="text"
            value={node.data.label || ''}
            onChange={(e) => handleChange('label', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-4">
          <div className="text-sm font-medium text-gray-900">
            {nodeType.name}
          </div>
          <div className="text-xs text-gray-500 mb-4">
            {nodeType.description}
          </div>

          {nodeType.inputs.map((input) => (
            <div key={input.name}>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {input.description || input.name}
                {input.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              {renderInput(input)}
            </div>
          ))}
        </div>

        {/* Retry Configuration */}
        {nodeType.category === 'action' && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="mb-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={node.data.retry?.enabled || false}
                  onChange={(e) => {
                    const retry = node.data.retry || {};
                    handleChange('retry', { ...retry, enabled: e.target.checked });
                  }}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium text-gray-700">启用重试</span>
              </label>
            </div>

            {node.data.retry?.enabled && (
              <div className="space-y-3 ml-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    重试次数
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={node.data.retry?.count || 3}
                    onChange={(e) => {
                      const retry = node.data.retry || {};
                      handleChange('retry', { ...retry, count: parseInt(e.target.value) });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    延迟 (毫秒)
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="100"
                    value={node.data.retry?.delay || 1000}
                    onChange={(e) => {
                      const retry = node.data.retry || {};
                      handleChange('retry', { ...retry, delay: parseInt(e.target.value) });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    退避策略
                  </label>
                  <select
                    value={node.data.retry?.backoff || 'fixed'}
                    onChange={(e) => {
                      const retry = node.data.retry || {};
                      handleChange('retry', { ...retry, backoff: e.target.value });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="fixed">固定延迟</option>
                    <option value="exponential">指数退避</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 pt-6 border-t border-gray-200">
          <button
            onClick={handleDeleteNode}
            className="w-full px-4 py-2 flex items-center justify-center gap-2 text-red-600 border border-red-300 rounded hover:bg-red-50"
          >
            <Trash2 size={16} />
            删除节点
          </button>
        </div>
      </div>
    </div>
  );
};
