import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { ReactFlowProvider } from 'reactflow';
import { useStore } from './store';
import { getNodeTypes } from './api';
import { WorkflowList } from './components/WorkflowList';
import { WorkflowEditor } from './components/WorkflowEditor';
import { ExecutionList } from './components/ExecutionList';
import { FileCode, History, Settings } from 'lucide-react';

function App() {
  const { setNodeTypes, currentWorkflow } = useStore();

  useEffect(() => {
    loadNodeTypes();
  }, []);

  const loadNodeTypes = async () => {
    try {
      const response = await getNodeTypes();
      setNodeTypes(response.data);
    } catch (error) {
      console.error('加载节点类型失败:', error);
    }
  };

  return (
    <BrowserRouter>
      <div className="h-screen flex flex-col bg-gray-50">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 shadow-sm">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileCode size={28} className="text-blue-500" />
              <h1 className="text-2xl font-bold text-gray-900">
                流程工作流
              </h1>
            </div>
            
            <nav className="flex items-center gap-4">
              <Link
                to="/"
                className="px-4 py-2 text-gray-700 hover:text-blue-500 flex items-center gap-2"
              >
                <FileCode size={18} />
                工作流
              </Link>
              <Link
                to="/executions"
                className="px-4 py-2 text-gray-700 hover:text-blue-500 flex items-center gap-2"
              >
                <History size={18} />
                执行历史
              </Link>
            </nav>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <aside className="w-80 bg-white border-r border-gray-200 overflow-hidden">
                    <WorkflowList />
                  </aside>
                  <main className="flex-1 overflow-hidden">
                    <ReactFlowProvider>
                      <WorkflowEditor />
                    </ReactFlowProvider>
                  </main>
                </>
              }
            />
            <Route
              path="/executions"
              element={
                <main className="flex-1 overflow-hidden">
                  <ExecutionList workflowId={currentWorkflow?.id} />
                </main>
              }
            />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
