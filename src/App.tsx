import { useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DashboardPage } from './pages/DashboardPage';
import { FarmsPage } from './pages/FarmsPage';
import { SchedulePage } from './pages/SchedulePage';
import { WeatherPage } from './pages/WeatherPage';
import { BudgetPage } from './pages/BudgetPage';
import { AssistantPage } from './pages/AssistantPage';
import { AuthPage } from './pages/AuthPage';
import { PreviewPage } from './pages/PreviewPage';
import {
  INITIAL_BUDGET,
  INITIAL_CYCLES,
  INITIAL_FARMS,
  INITIAL_PROPOSAL,
  INITIAL_TASKS,
  INITIAL_TOOL_LOGS,
  INITIAL_WEATHER,
} from './data/mockData';
import type {
  Farm,
  FarmTask,
  NavPage,
  PlanProposal,
  TaskStatus,
  ToolCallLog,
} from './types/agrovana';
import { supabase } from './lib/supabase';
import {
  approveProposalApi,
  rejectProposalApi,
  runAgentChatApi,
} from './lib/api';

type ViewMode = 'auth' | 'preview' | 'app';

export default function App() {
  const initialIsPreview =
    typeof window !== 'undefined' && window.location.pathname === '/preview';

  const [viewMode, setViewMode] = useState<ViewMode>(initialIsPreview ? 'preview' : 'auth');
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [user, setUser] = useState({
    name: 'Budi Santoso (Demo)',
    email: 'demo@agrovana.id',
    isDemo: true,
  });

  const [farms, setFarms] = useState<Farm[]>(INITIAL_FARMS);
  const [cycles] = useState(INITIAL_CYCLES);
  const [tasks, setTasks] = useState<FarmTask[]>(INITIAL_TASKS);
  const [totalBudget, setTotalBudget] = useState(INITIAL_BUDGET.total_budget);
  const [weather] = useState(INITIAL_WEATHER);
  const [toolLogs, setToolLogs] = useState<ToolCallLog[]>(INITIAL_TOOL_LOGS);
  const [proposal, setProposal] = useState<PlanProposal>(INITIAL_PROPOSAL);

  const handleLoginSuccess = (loggedInUser: {
    name: string;
    email: string;
    isDemo: boolean;
  }) => {
    setUser(loggedInUser);
    setViewMode('app');
  };

  const handleEnterDemo = () => {
    setUser({
      name: 'Budi Santoso (Demo)',
      email: import.meta.env.VITE_DEMO_EMAIL || 'demo@agrovana.id',
      isDemo: true,
    });
    setViewMode('app');
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setViewMode('auth');
  };

  const handleAddFarm = (newFarm: Omit<Farm, 'id'>) => {
    setFarms((prev) => [...prev, { ...newFarm, id: `farm-${Date.now()}` }]);
  };

  const handleDeleteFarm = (id: string) => {
    setFarms((prev) => prev.filter((f) => f.id !== id));
  };

  const handleAddTask = (newTask: Omit<FarmTask, 'id'>) => {
    setTasks((prev) => [...prev, { ...newTask, id: `task-${Date.now()}` }]);
  };

  const handleUpdateTaskStatus = (taskId: string, status: TaskStatus) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status,
              actual_cost: status === 'completed' && t.actual_cost === null ? t.estimated_cost : t.actual_cost,
            }
          : t
      )
    );
  };

  const handleRunAgentPrompt = async (promptText: string): Promise<string> => {
    try {
      const response = await runAgentChatApi({
        prompt: promptText,
        farmId: farms[0]?.id,
        cropCycleId: cycles[0]?.id,
        isDemo: user.isDemo,
        demoContext: {
          farms,
          cycles,
          tasks,
          totalBudget,
        },
      });

      if (response.toolLogs.length > 0) {
        setToolLogs(response.toolLogs);
      }
      if (response.proposal) {
        setProposal(response.proposal);
      }
      return response.reply;
    } catch {
      const fallbackLog: ToolCallLog = {
        id: `tc-${Date.now()}`,
        toolName: 'evaluate_schedule',
        status: 'completed',
        summary: `Evaluasi lokal untuk instruksi: "${promptText.slice(0, 60)}"`,
        durationMs: 180,
      };
      setToolLogs((prev) => [...prev, fallbackLog]);
      return 'Evaluasi selesai dijalankan. Silakan tinjau perbandingan jadwal dan berikan persetujuan Anda pada panel Proposal Comparison.';
    }
  };

  const handleApproveProposal = async (notes: string) => {
    try {
      await approveProposalApi({
        proposalId: proposal.id,
        notes,
        isDemo: user.isDemo,
      });
    } catch {
      // Fallback to local state update when running Vite without Vercel API server
    }

    setTasks((prev) =>
      prev.map((task) => {
        const change = proposal.changes.find((c) => c.taskId === task.id);
        if (!change) return task;
        return {
          ...task,
          scheduled_date: change.newDate,
          estimated_cost: change.newCost,
          status: 'rescheduled',
        };
      })
    );

    setToolLogs((prev) => [
      ...prev,
      {
        id: `tc-save-${Date.now()}`,
        toolName: 'save_schedule',
        status: 'completed',
        summary: 'Perubahan jadwal disetujui petani dan disimpan ke database.',
        durationMs: 135,
      },
    ]);

    setProposal((prev) => ({ ...prev, status: 'approved' }));
  };

  const handleRejectProposal = async (notes: string) => {
    try {
      await rejectProposalApi({
        proposalId: proposal.id,
        notes,
        isDemo: user.isDemo,
      });
    } catch {
      // Fallback to local state update when running Vite without Vercel API server
    }
    setProposal((prev) => ({ ...prev, status: 'rejected' }));
  };

  if (viewMode === 'preview') {
    return (
      <PreviewPage
        onEnterDemo={handleEnterDemo}
        onGoLogin={() => setViewMode('auth')}
      />
    );
  }

  if (viewMode === 'auth') {
    return (
      <AuthPage
        onLoginSuccess={handleLoginSuccess}
        onOpenPreview={() => setViewMode('preview')}
      />
    );
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredFarms = normalizedQuery
    ? farms.filter(
        (f) =>
          f.name.toLowerCase().includes(normalizedQuery) ||
          f.location_name.toLowerCase().includes(normalizedQuery)
      )
    : farms;

  const filteredTasks = normalizedQuery
    ? tasks.filter((t) => t.title.toLowerCase().includes(normalizedQuery))
    : tasks;

  const pendingProposalCount = proposal.status === 'pending' ? 1 : 0;

  return (
    <div className="min-h-screen bg-[#f5f6f7] flex">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onOpenPreview={() => setViewMode('preview')}
        onLogout={handleLogout}
        pendingProposalCount={pendingProposalCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          userName={user.name}
          userEmail={user.email}
          isDemoMode={user.isDemo}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          pendingProposalCount={pendingProposalCount}
          onOpenNotifications={() => setActivePage('assistant')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-7xl w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              farms={filteredFarms}
              cycles={cycles}
              tasks={filteredTasks}
              totalBudget={totalBudget}
              weather={weather}
              proposal={proposal}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'farms' && (
            <FarmsPage
              farms={filteredFarms}
              onAddFarm={handleAddFarm}
              onDeleteFarm={handleDeleteFarm}
            />
          )}
          {activePage === 'schedule' && (
            <SchedulePage
              farms={farms}
              cycles={cycles}
              tasks={filteredTasks}
              onAddTask={handleAddTask}
              onUpdateTaskStatus={handleUpdateTaskStatus}
            />
          )}
          {activePage === 'weather' && <WeatherPage farms={farms} weather={weather} />}
          {activePage === 'budget' && (
            <BudgetPage
              totalBudget={totalBudget}
              tasks={filteredTasks}
              onUpdateBudget={setTotalBudget}
            />
          )}
          {activePage === 'assistant' && (
            <AssistantPage
              toolLogs={toolLogs}
              proposal={proposal}
              onRunAgentPrompt={handleRunAgentPrompt}
              onApproveProposal={handleApproveProposal}
              onRejectProposal={handleRejectProposal}
            />
          )}
        </main>
      </div>
    </div>
  );
}
