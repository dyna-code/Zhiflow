import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { getExecutions, getExecution } from '../api';
import { formatDistanceToNow } from 'date-fns';
import { CheckCircle, XCircle, Clock, Loader, ChevronRight, RefreshCw } from 'lucide-react';

interface Props {
  workflowId?: string;
}

export const ExecutionList: React.FC<Props> = ({ workflowId }) => {
  const { executions, setExecutions, setCurrentExecution } = useStore();
  const [selectedExecution, setSelectedExecution] = useState<any | null>(null);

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

  const loadExecutionDetail = async (id: string) => {
    try {
      const response = await getExecution(id);
      setSelectedExecution(response.data);
    } catch (error) {
      console.error('加载执行详情失败:', error);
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
    <div className="h-full flex">
      {/* Execution List */}
      <div className="w-96 border-r border-gray-200 flex flex-col">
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
                  onClick={() => loadExecutionDetail(execution.id)}
                  className={`p-3 bg-white rounded border cursor-pointer ${
                    selectedExecution?.id === execution.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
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

      {/* Execution Detail */}
      <div className="flex-1 overflow-y-auto p-6">
        {selectedExecution ? (
          <div>
            <div className="mb-6">
              <h3 className="text-xl font-semibold mb-2">执行详情</h3>
              <div className="text-sm text-gray-600">
                执行ID: {selectedExecution.id}
              </div>
              <div className="flex items-center gap-4 mt-2 text-sm">
                <div className="flex items-center gap-1">
                  {getStatusIcon(selectedExecution.status)}
                  <span>{getStatusText(selectedExecution.status)}</span>
                </div>
                <div className="text-gray-500">
                  {formatDistanceToNow(new Date(selectedExecution.startedAt), { addSuffix: true })}
                </div>
              </div>
            </div>

            {/* Node Executions */}
            <div className="space-y-4">
              {selectedExecution.nodeExecutions?.map((node: any, idx: number) => (
                <div key={idx} className="border border-gray-200 rounded-lg p-4 bg-white">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="font-medium text-gray-900">{node.nodeName}</div>
                      <div className="text-xs text-gray-500">节点ID: {node.nodeId}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(node.status)}
                      <span className="text-sm">{getStatusText(node.status)}</span>
                    </div>
                  </div>

                  {/* Retry History */}
                  {node.retryHistory && node.retryHistory.length > 0 && (
                    <div className="mb-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                      <div className="flex items-center gap-2 text-sm font-medium text-yellow-800 mb-2">
                        <RefreshCw size={14} />
                        重试记录 ({node.retryAttempts || 0} 次重试)
                      </div>
                      <div className="space-y-2">
                        {node.retryHistory.map((retry: any, retryIdx: number) => (
                          <div key={retryIdx} className="text-xs bg-white p-2 rounded border border-yellow-100">
                            <div className="flex items-start justify-between">
                              <span className="font-medium text-yellow-900">
                                尝试 #{retry.attempt}
                              </span>
                              <span className="text-gray-500">
                                {new Date(retry.timestamp).toLocaleTimeString('zh-CN')}
                              </span>
                            </div>
                            <div className="text-red-600 mt-1">{retry.error}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Error */}
                  {node.error && (
                    <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
                      <div className="font-medium mb-1">错误</div>
                      <div className="text-xs">{node.error}</div>
                    </div>
                  )}

                  {/* Output */}
                  {node.output && (
                    <div className="mt-3">
                      <div className="text-xs font-medium text-gray-700 mb-1">输出</div>
                      <pre className="text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                        {JSON.stringify(node.output, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-500">
            <div className="text-center">
              <ChevronRight size={48} className="mx-auto mb-2 opacity-30" />
              <p>选择一个执行记录查看详情</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
