import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { getWorkflows, createWorkflow, deleteWorkflow } from '../api';
import { Plus, Trash2, Play } from 'lucide-react';

export const WorkflowList: React.FC = () => {
  const { workflows, setWorkflows, currentWorkflow, setCurrentWorkflow } = useStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    setLoading(true);
    try {
      const response = await getWorkflows();
      setWorkflows(response.data);
    } catch (error) {
      console.error('加载工作流失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    const name = prompt('请输入工作流名称:');
    if (!name) return;

    try {
      const response = await createWorkflow({ name });
      setWorkflows([...workflows, response.data]);
      setCurrentWorkflow(response.data);
    } catch (error: any) {
      alert('创建失败: ' + error.message);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!confirm('确定要删除此工作流吗？')) return;

    try {
      await deleteWorkflow(id);
      setWorkflows(workflows.filter(w => w.id !== id));
      if (currentWorkflow?.id === id) {
        setCurrentWorkflow(null);
      }
    } catch (error: any) {
      alert('删除失败: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="p-4">
        <div className="text-center text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <button
          onClick={handleCreate}
          className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center justify-center gap-2"
        >
          <Plus size={16} />
          新建工作流
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <h2 className="text-lg font-semibold mb-4">工作流列表</h2>
        
        {workflows.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            暂无工作流
          </div>
        ) : (
          <div className="space-y-2">
            {workflows.map((workflow) => (
              <div
                key={workflow.id}
                onClick={() => setCurrentWorkflow(workflow)}
                className={`p-3 rounded cursor-pointer border-2 ${
                  currentWorkflow?.id === workflow.id
                    ? 'bg-blue-50 border-blue-500'
                    : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 truncate">
                      {workflow.name}
                    </div>
                    {workflow.description && (
                      <div className="text-xs text-gray-500 mt-1">
                        {workflow.description}
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      {workflow.active ? (
                        <span className="px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded">
                          已激活
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">
                          未激活
                        </span>
                      )}
                      {workflow.trigger && (
                        <span className="text-xs text-gray-500">
                          {workflow.trigger.type === 'manual' && '手动触发'}
                          {workflow.trigger.type === 'cron' && '定时触发'}
                          {workflow.trigger.type === 'webhook' && 'Webhook触发'}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <button
                    onClick={(e) => handleDelete(workflow.id, e)}
                    className="p-1 hover:bg-red-50 text-red-500 rounded"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
