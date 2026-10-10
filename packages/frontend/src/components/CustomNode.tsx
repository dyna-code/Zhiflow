import React from 'react';
import { Handle, Position } from 'reactflow';
import { useStore } from '../store';

export const CustomNode: React.FC<any> = ({ id, data, selected }) => {
  const nodeTypes = useStore(state => state.nodeTypes);
  const nodeType = nodeTypes.find(nt => nt.type === data.nodeType);

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'trigger':
        return 'bg-purple-500';
      case 'action':
        return 'bg-blue-500';
      case 'logic':
        return 'bg-orange-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'trigger':
        return '触发器';
      case 'action':
        return '动作';
      case 'logic':
        return '逻辑';
      default:
        return '节点';
    }
  };

  return (
    <div
      className={`px-4 py-3 shadow-md rounded-lg border-2 bg-white min-w-[200px] ${
        selected ? 'border-blue-500' : 'border-gray-300'
      }`}
    >
      <Handle type="target" position={Position.Top} className="w-3 h-3" />
      
      <div className="flex items-center gap-2 mb-1">
        <span
          className={`px-2 py-0.5 text-xs text-white rounded ${getCategoryColor(
            nodeType?.category || 'action'
          )}`}
        >
          {getCategoryLabel(nodeType?.category || 'action')}
        </span>
      </div>
      
      <div className="font-medium text-gray-800">
        {data.label || nodeType?.name || data.nodeType}
      </div>
      
      <div className="text-xs text-gray-500 mt-1">
        {nodeType?.description}
      </div>

      {/* IF节点有两个输出 */}
      {data.nodeType === 'if' ? (
        <>
          <Handle
            type="source"
            position={Position.Bottom}
            id="true"
            className="w-3 h-3"
            style={{ left: '30%' }}
          />
          <Handle
            type="source"
            position={Position.Bottom}
            id="false"
            className="w-3 h-3"
            style={{ left: '70%' }}
          />
        </>
      ) : (
        <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
      )}
    </div>
  );
};
