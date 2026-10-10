import React, { useState } from 'react';
import { useStore } from '../store';
import { v4 as uuidv4 } from 'uuid';
import { useReactFlow } from 'reactflow';
import { ChevronDown, ChevronRight } from 'lucide-react';

export const NodePanel: React.FC = () => {
  const nodeTypes = useStore(state => state.nodeTypes);
  const { setNodes } = useReactFlow();
  
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    trigger: true,
    action: true,
    logic: true,
  });

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const handleDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  const onDrop = (event: React.DragEvent) => {
    event.preventDefault();

    const nodeType = event.dataTransfer.getData('application/reactflow');
    const nodeTypeData = nodeTypes.find(nt => nt.type === nodeType);
    if (!nodeTypeData) return;

    const position = {
      x: event.clientX - 250,
      y: event.clientY - 100,
    };

    const newNode = {
      id: uuidv4(),
      type: 'custom',
      position,
      data: {
        label: nodeTypeData.name,
        nodeType: nodeType,
      },
    };

    setNodes((nds) => nds.concat(newNode));
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'trigger':
        return '触发器';
      case 'action':
        return '动作节点';
      case 'logic':
        return '逻辑节点';
      default:
        return category;
    }
  };

  const categories = ['trigger', 'action', 'logic'];

  return (
    <div
      className="w-64 bg-white border-r border-gray-200 overflow-y-auto"
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="p-4">
        <h2 className="text-lg font-semibold mb-4">节点库</h2>

        {categories.map(category => {
          const categoryNodes = nodeTypes.filter(nt => nt.category === category);
          const isExpanded = expandedCategories[category];

          return (
            <div key={category} className="mb-4">
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center justify-between px-3 py-2 text-left font-medium text-gray-700 bg-gray-50 rounded hover:bg-gray-100"
              >
                <span>{getCategoryLabel(category)}</span>
                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>

              {isExpanded && (
                <div className="mt-2 space-y-1">
                  {categoryNodes.map(nodeType => (
                    <div
                      key={nodeType.type}
                      draggable
                      onDragStart={(e) => handleDragStart(e, nodeType.type)}
                      className="p-3 bg-gray-50 rounded cursor-move hover:bg-gray-100 border border-gray-200"
                    >
                      <div className="font-medium text-sm text-gray-800">
                        {nodeType.name}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {nodeType.description}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
