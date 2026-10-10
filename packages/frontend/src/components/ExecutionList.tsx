import React, { useEffect } from 'react';
import { useStore } from '../store';
import { getExecutions } from '../api';
import { formatDistanceToNow } from 'date-fns';
import { CheckCircle, XCircle, Clock, Loader } from 'lucide-react';

interface Props {
  workflowId?: string;
}

export const ExecutionList: React.FC<Props> = ({ workflowId }) => {
  const { executions, setExecutions, setCurrentExecution } = useStore();

  useEffect(() => {
    loadExecutions();
    const interval = setInterval(loadExecutions, 5000);
    return () => clearInterval(interval);
  }, [workflowId]);

  const loadExecutions = async () => {
    try {
      const response = await getExecutions(workflowId);
      setExecutions(response.data);
    } catch (error) {
      console.error('加载执行记录失败:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="text-green-500" size={20} />;
      case 'error':
        return <XCircle className="text-red-500" size={20} />;
      case 'running':
        return <Loader className="text-blue-500 animate-spin" size={20} />;
      default:
        return <Clock className="text-gray-500" size={20} />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'success':
        return '成功';
      case 'error':
        return '失败';
      case 'running':
        return '运行中';
      default:
        return '等待中';
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold">执行历史</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {executions.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            暂无执行记录
          </div>
        ) : (
          <div className="space-y-2">
            {executions.map((execution) => (
              <div
                key={execution.id}
                onClick={() => setCurrentExecution(execution)}
                className="p-3 bg-white rounded border border-gray-200 hover:border-gray-300 cursor-pointer"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(execution.status)}
                    <span className="font-medium text-gray-900">
                      {getStatusText(execution.status)}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(execution.startedAt), {
                      addSuffix: true,
                    })}
                  </span>
                </div>

                <div className="text-sm text-gray-600">
                  执行ID: {execution.id.substring(0, 8)}...
                </div>

                {execution.error && (
                  <div className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded">
                    {execution.error}
                  </div>
                )}

                <div className="mt-2 text-xs text-gray-500">
                  节点执行: {execution.nodeExecutions.filter(n => n.status === 'success').length}/
                  {execution.nodeExecutions.length}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
