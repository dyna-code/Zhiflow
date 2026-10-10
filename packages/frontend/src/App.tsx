import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { ReactFlowProvider } from 'reactflow';
import axios from 'axios';
import { useStore } from './store';
import { getNodeTypes } from './api';
import { WorkflowList } from './components/WorkflowList';
import { WorkflowEditor } from './components/WorkflowEditor';
import { ExecutionList } from './components/ExecutionList';
import { LoginPage } from './pages/Login';
import { SetupPage } from './pages/Setup';
import { UsersPage } from './pages/Users';
import { FileCode, History, Users as UsersIcon, LogOut } from 'lucide-react';

function App() {
  const { setNodeTypes, currentWorkflow } = useStore();
  const [setupNeeded, setSetupNeeded] = useState<boolean | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    checkSetupStatus();
    checkAuth();
  }, []);

  const checkSetupStatus = async () => {
    try {
      const response = await axios.get('/api/auth/setup-needed');
      setSetupNeeded(response.data.setupNeeded);
    } catch (error) {
      console.error('Failed to check setup status:', error);
    }
  };

  const checkAuth = () => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
      setIsAuthenticated(true);
      setCurrentUser(JSON.parse(user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      loadNodeTypes();
    }
  };

  const loadNodeTypes = async () => {
    try {
      const response = await getNodeTypes();
      setNodeTypes(response.data);
    } catch (error) {
      console.error('加载节点类型失败:', error);
      // If unauthorized, clear auth
      if ((error as any).response?.status === 401) {
        handleLogout();
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  // Show loading while checking setup status
  if (setupNeeded === null) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-gray-600">加载中...</div>
      </div>
    );
  }

  // Redirect to setup if needed
  if (setupNeeded) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/setup" element={<SetupPage />} />
          <Route path="*" element={<Navigate to="/setup" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Show login if not authenticated
  if (!isAuthenticated) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Main app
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
            
            <div className="flex items-center gap-4">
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
                {currentUser?.role === 'admin' && (
                  <Link
                    to="/users"
                    className="px-4 py-2 text-gray-700 hover:text-blue-500 flex items-center gap-2"
                  >
                    <UsersIcon size={18} />
                    用户管理
                  </Link>
                )}
              </nav>
              <div className="border-l border-gray-300 pl-4 flex items-center gap-3">
                <span className="text-sm text-gray-600">{currentUser?.username}</span>
                <button
                  onClick={handleLogout}
                  className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded"
                  title="退出登录"
                >
                  <LogOut size={18} />
                </button>
              </div>
            </div>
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
            {currentUser?.role === 'admin' && (
              <Route path="/users" element={<UsersPage />} />
            )}
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
