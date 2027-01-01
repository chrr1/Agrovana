import { useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ToastContainer, type ToastItem } from './components/ui/Toast';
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
  CropCycle,
  Farm,
  FarmTask,
  GrowthStage,
  NavPage,
  PlanProposal,
  TaskStatus,
  ToolCallLog,
  WeatherForecastDay,
} from './types/agrovana';
import { supabase } from './lib/supabase';
import {
  approveProposalApi,
  createCropCycleApi,
  createFarmApi,
  createScheduleTaskApi,
  deleteScheduleTaskApi,
  deleteFarmApi,
  fetchBudgetApi,
  fetchCropCyclesApi,
  fetchFarmsApi,
  fetchSchedulesApi,
  fetchWeatherApi,
  rejectProposalApi,
  runAgentChatApi,
  updateBudgetApi,
  updateCropCycleApi,
  updateCropCycleStageApi,
  updateScheduleTaskApi,
  updateScheduleTaskStatusApi,
  type EditedProposalChange,
} from './lib/api';
import { runLocalAgentFallback } from './lib/localAgentFallback';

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

  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string>('');
  const [cycles, setCycles] = useState<CropCycle[]>([]);
  const [tasks, setTasks] = useState<FarmTask[]>([]);
  const [totalBudget, setTotalBudget] = useState(0);
  const [weather, setWeather] = useState<WeatherForecastDay[]>(INITIAL_WEATHER);
  const [toolLogs, setToolLogs] = useState<ToolCallLog[]>([]);
  const [proposal, setProposal] = useState<PlanProposal | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isSwitchingFarm, setIsSwitchingFarm] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const showToast = (type: ToastItem['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const loadDemoData = () => {
    setFarms(INITIAL_FARMS);
    setSelectedFarmId(INITIAL_FARMS[0]?.id ?? '');
    setCycles(INITIAL_CYCLES);
    setTasks(INITIAL_TASKS);
    setTotalBudget(INITIAL_BUDGET.total_budget);
    setWeather(INITIAL_WEATHER);
    setToolLogs(INITIAL_TOOL_LOGS);
    setProposal(INITIAL_PROPOSAL);
  };

  const clearUserData = () => {
    setFarms([]);
    setSelectedFarmId('');
    setCycles([]);
    setTasks([]);
    setTotalBudget(0);
    setWeather([]);
    setToolLogs([]);
    setProposal(null);
  };

  const loadBudgetForCycle = async (
    cycleId: string | undefined,
    isDemoAccount: boolean
  ): Promise<number> => {
    if (!cycleId) return 0;
    if (isDemoAccount) return INITIAL_BUDGET.total_budget;
    try {
      const budget = await fetchBudgetApi(cycleId, false);
      if (budget !== null) return budget;
    } catch {
      // Fallback to direct Supabase query when running plain Vite dev
    }
    if (supabase) {
      const { data } = await supabase
        .from('farm_budgets')
        .select('total_budget')
        .eq('crop_cycle_id', cycleId)
        .maybeSingle();
      if (data?.total_budget !== undefined) {
        return Number(data.total_budget);
      }
    }
    return 0;
  };

  // Restore active Supabase session on mount
  useEffect(() => {
    if (!supabase || initialIsPreview) return;
    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user;
      if (sessionUser) {
        const displayName =
          (sessionUser.user_metadata?.full_name as string | undefined) ||
          sessionUser.email?.split('@')[0] ||
          'Petani Agrovana';
        clearUserData();
        setUser({
          name: displayName,
          email: sessionUser.email || '',
          isDemo: false,
        });
        setViewMode('app');
      }
    });
  }, [initialIsPreview]);

  // Hydrate data from backend APIs (with direct Supabase fallback) when entering the app
  useEffect(() => {
    if (viewMode !== 'app') return;

    let cancelled = false;
    const loadData = async () => {
      setIsInitialLoading(true);
      try {
        if (!user.isDemo) {
          try {
            const [remoteFarms, remoteCycles, remoteTasks] = await Promise.all([
              fetchFarmsApi(false),
              fetchCropCyclesApi(false),
              fetchSchedulesApi(false),
            ]);
            if (cancelled) return;
            setFarms(remoteFarms);
            setCycles(remoteCycles);
            setTasks(remoteTasks);

            if (remoteCycles[0]?.id) {
              const budget = await fetchBudgetApi(remoteCycles[0].id, false);
              if (!cancelled && budget !== null) {
                setTotalBudget(budget);
              }
            }
            if (remoteFarms[0]) {
              const liveWeather = await fetchWeatherApi(remoteFarms[0], false);
              if (!cancelled && liveWeather.length > 0) {
                setWeather(liveWeather);
              }
            }
          } catch {
            // Fallback to direct Supabase queries when running plain Vite dev without /api server
            if (!supabase) return;
            const [{ data: fData }, { data: cData }, { data: tData }] = await Promise.all([
              supabase.from('farms').select('*').order('created_at', { ascending: true }),
              supabase.from('crop_cycles').select('*').order('created_at', { ascending: false }),
              supabase.from('farm_tasks').select('*').order('scheduled_date', { ascending: true }),
            ]);
            if (cancelled) return;
            const loadedFarms = (fData || []) as Farm[];
            const loadedCycles = (cData || []) as CropCycle[];
            const loadedTasks = (tData || []) as FarmTask[];
            setFarms(loadedFarms);
            setCycles(loadedCycles);
            setTasks(loadedTasks);

            if (loadedCycles[0]?.id) {
              const { data: bData } = await supabase
                .from('farm_budgets')
                .select('total_budget')
                .eq('crop_cycle_id', loadedCycles[0].id)
                .maybeSingle();
              if (!cancelled && bData?.total_budget !== undefined) {
                setTotalBudget(Number(bData.total_budget));
              }
            }

            if (loadedFarms[0]) {
              try {
                const liveWeather = await fetchWeatherApi(loadedFarms[0], false);
                if (!cancelled && liveWeather.length > 0) {
                  setWeather(liveWeather);
                }
              } catch {
                // Keep empty weather if offline
              }
            }
          }
        } else {
          loadDemoData();
          if (INITIAL_FARMS[0]) {
            try {
              const liveWeather = await fetchWeatherApi(INITIAL_FARMS[0], true);
              if (!cancelled && liveWeather.length > 0) {
                setWeather(liveWeather);
              }
            } catch {
              // Keep INITIAL_WEATHER fallback
            }
          }
        }
      } finally {
        if (!cancelled) {
          setIsInitialLoading(false);
        }
      }
    };

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [viewMode, user.isDemo]);

  const handleLoginSuccess = (loggedInUser: {
    name: string;
    email: string;
    isDemo: boolean;
  }) => {
    if (loggedInUser.isDemo) {
      loadDemoData();
    } else {
      clearUserData();
    }
    setUser(loggedInUser);
    setViewMode('app');
  };

  const handleEnterDemo = () => {
    loadDemoData();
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

  // Keep selectedFarmId valid whenever farms list changes
  useEffect(() => {
    if (farms.length === 0) {
      setSelectedFarmId('');
      return;
    }
    if (!farms.some((f) => f.id === selectedFarmId)) {
      setSelectedFarmId(farms[0].id);
    }
  }, [farms, selectedFarmId]);

  const handleSelectFarm = async (farmId: string) => {
    setSelectedFarmId(farmId);
    const targetFarm = farms.find((f) => f.id === farmId);
    if (!targetFarm) return;

    setIsSwitchingFarm(true);
    try {
      const farmCycles = cycles.filter((c) => c.farm_id === farmId);
      const targetCycle =
        farmCycles.find((c) => c.status === 'active') ?? farmCycles[0];

      const [liveWeather, nextBudget] = await Promise.all([
        fetchWeatherApi(targetFarm, user.isDemo).catch(() => [] as WeatherForecastDay[]),
        loadBudgetForCycle(targetCycle?.id, user.isDemo),
      ]);

      if (liveWeather.length > 0) {
        setWeather(liveWeather);
      }
      setTotalBudget(nextBudget);
    } finally {
      setIsSwitchingFarm(false);
    }
  };

  const handleAddFarm = async (newFarm: Omit<Farm, 'id'>) => {
    let addedFarm: Farm = { ...newFarm, id: `farm-${Date.now()}` };
    if (!user.isDemo) {
      let savedViaApi = false;
      try {
        addedFarm = await createFarmApi(newFarm, false);
        savedViaApi = true;
      } catch {
        // Fallback to direct Supabase insert when running plain Vite dev
        if (supabase) {
          const { data: sessionData } = await supabase.auth.getUser();
          if (sessionData.user) {
            const { data: inserted } = await supabase
              .from('farms')
              .insert({ user_id: sessionData.user.id, ...newFarm })
              .select('*')
              .single();
            if (inserted) {
              addedFarm = inserted as Farm;
              savedViaApi = true;
            }
          }
        }
      }
      void savedViaApi;
    }

    setFarms((prev) => [...prev, addedFarm]);
    showToast('success', `Lahan "${addedFarm.name}" berhasil disimpan.`);

    // Fetch live weather for newly added farm
    try {
      const liveWeather = await fetchWeatherApi(addedFarm, user.isDemo);
      if (liveWeather.length > 0) {
        setWeather(liveWeather);
      }
    } catch {
      // Ignore weather fetch error
    }
  };

  const handleDeleteFarm = async (id: string) => {
    if (!user.isDemo) {
      try {
        await deleteFarmApi(id, false);
      } catch (apiError) {
        // Vite does not serve Vercel API routes, so use the authenticated
        // Supabase browser client as a fallback when it is configured.
        if (!supabase) {
          throw new Error(
            apiError instanceof Error
              ? apiError.message
              : 'Periksa koneksi backend lalu coba lagi.'
          );
        }

        const { data, error } = await supabase
          .from('farms')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();

        if (error || !data) {
          throw new Error(error?.message || 'Lahan tidak ditemukan atau akses ditolak.');
        }
      }
    }

    const deletedCycleIds = new Set(
      cycles.filter((cycle) => cycle.farm_id === id).map((cycle) => cycle.id)
    );
    const remainingFarms = farms.filter((farm) => farm.id !== id);
    const remainingCycles = cycles.filter((cycle) => !deletedCycleIds.has(cycle.id));
    setFarms(remainingFarms);
    setCycles(remainingCycles);
    setTasks((prev) => prev.filter((task) => !deletedCycleIds.has(task.crop_cycle_id)));

    if (selectedFarmId === id) {
      const nextFarm = remainingFarms[0];
      setSelectedFarmId(nextFarm?.id ?? '');
      if (nextFarm) {
        const nextFarmCycles = remainingCycles.filter((c) => c.farm_id === nextFarm.id);
        const nextCycle =
          nextFarmCycles.find((c) => c.status === 'active') ?? nextFarmCycles[0];
        const [nextWeather, nextBudget] = await Promise.all([
          fetchWeatherApi(nextFarm, user.isDemo).catch(() => [] as WeatherForecastDay[]),
          loadBudgetForCycle(nextCycle?.id, user.isDemo),
        ]);
        setWeather(nextWeather);
        setTotalBudget(nextBudget);
      } else {
        setWeather([]);
        setTotalBudget(0);
      }
    } else if (deletedCycleIds.has(cycles[0]?.id || '')) {
      const nextBudget = await loadBudgetForCycle(remainingCycles[0]?.id, user.isDemo);
      setTotalBudget(nextBudget);
    }
    showToast('info', 'Lahan dan data terkait berhasil dihapus.');
  };

  const addDaysIso = (dateStr: string, days: number): string => {
    const d = new Date(`${dateStr}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return dateStr;
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const handleCreateCropCycle = async (
    newCycle: Omit<CropCycle, 'id'>,
    generateInitialTasks: boolean
  ) => {
    let createdCycle: CropCycle = { ...newCycle, id: `cycle-${Date.now()}` };
    const closingActiveCycleIds = cycles
      .filter((cycle) => cycle.farm_id === newCycle.farm_id && cycle.status === 'active')
      .map((cycle) => cycle.id);

    if (!user.isDemo) {
      try {
        createdCycle = await createCropCycleApi(newCycle, false);
      } catch {
        if (supabase) {
          await supabase
            .from('crop_cycles')
            .update({ status: 'completed' })
            .eq('farm_id', newCycle.farm_id)
            .eq('status', 'active');
          const { data: inserted } = await supabase
            .from('crop_cycles')
            .insert(newCycle)
            .select('*')
            .single();
          if (inserted) {
            createdCycle = inserted as CropCycle;
          } else if (closingActiveCycleIds.length > 0) {
            await supabase
              .from('crop_cycles')
              .update({ status: 'active' })
              .in('id', closingActiveCycleIds);
          }
        }
      }
    }

    setCycles((prev) => [
      createdCycle,
      ...prev.map((cycle) => closingActiveCycleIds.includes(cycle.id)
        ? { ...cycle, status: 'completed' as const }
        : cycle),
    ]);
    setTotalBudget(0);

    if (generateInitialTasks) {
      const templates: Array<Omit<FarmTask, 'id' | 'crop_cycle_id'>> = [
        {
          title: 'Olah Tanah & Perbaikan Pematang',
          description: 'Pembajakan traktor dan perataan lahan sebelum tanam.',
          task_type: 'persiapan_lahan',
          scheduled_date: addDaysIso(createdCycle.planting_date, -5),
          estimated_cost: 900000,
          actual_cost: null,
          status: 'pending',
        },
        {
          title: `Penanaman Bibit ${createdCycle.variety}`,
          description: 'Tanam sistem jajar legowo 2:1 sesuai anjuran Kementan RI.',
          task_type: 'penanaman',
          scheduled_date: createdCycle.planting_date,
          estimated_cost: 1050000,
          actual_cost: null,
          status: 'pending',
        },
        {
          title: 'Pemupukan Susulan I (Urea + NPK)',
          description: 'Aplikasi pupuk susulan fase vegetatif awal (14–21 HST).',
          task_type: 'pemupukan',
          scheduled_date: addDaysIso(createdCycle.planting_date, 18),
          estimated_cost: 850000,
          actual_cost: null,
          status: 'pending',
        },
        {
          title: 'Penyiangan Gulma & Pengaturan Air',
          description: 'Pengendalian gulma mekanis dan pemeriksaan saluran drainase.',
          task_type: 'pemeliharaan',
          scheduled_date: addDaysIso(createdCycle.planting_date, 21),
          estimated_cost: 450000,
          actual_cost: null,
          status: 'pending',
        },
        {
          title: 'Pemupukan Susulan II & Pengamatan OPT',
          description: 'Pemupukan fase primordia dan pengecekan wereng/blas.',
          task_type: 'pemupukan',
          scheduled_date: addDaysIso(createdCycle.planting_date, 35),
          estimated_cost: 750000,
          actual_cost: null,
          status: 'pending',
        },
        {
          title: 'Panen Padi',
          description: 'Perkiraan panen saat 90–95% bulir menguning.',
          task_type: 'panen',
          scheduled_date: addDaysIso(createdCycle.planting_date, 110),
          estimated_cost: 1200000,
          actual_cost: null,
          status: 'pending',
        },
      ];

      const payloads = templates.map((t) => ({
        ...t,
        crop_cycle_id: createdCycle.id,
      }));

      let createdTasks: FarmTask[] = payloads.map((p, idx) => ({
        ...p,
        id: `task-${Date.now()}-${idx}`,
      }));

      if (!user.isDemo) {
        try {
          createdTasks = await Promise.all(
            payloads.map((p) => createScheduleTaskApi(p, false))
          );
        } catch {
          if (supabase) {
            const { data: insertedTasks } = await supabase
              .from('farm_tasks')
              .insert(payloads)
              .select('*');
            if (insertedTasks) {
              createdTasks = insertedTasks as FarmTask[];
            }
          }
        }
      }

      setTasks((prev) => [...prev, ...createdTasks]);
    }
    showToast('success', `Siklus budidaya ${createdCycle.variety} berhasil dibuat.`);
  };

  const handleUpdateCropCycle = async (
    cycleId: string,
    updates: Pick<CropCycle, 'variety' | 'planting_date' | 'plant_condition_notes'>
  ) => {
    let updatedCycle: CropCycle | null = null;
    try {
      const result = await updateCropCycleApi(cycleId, updates, user.isDemo);
      const existing = cycles.find((cycle) => cycle.id === cycleId);
      updatedCycle = existing ? { ...existing, ...result, ...updates } : result;
    } catch {
      if (supabase && !user.isDemo) {
        const { data } = await supabase
          .from('crop_cycles')
          .update(updates)
          .eq('id', cycleId)
          .select('*')
          .single();
        if (data) updatedCycle = data as CropCycle;

        await supabase
          .from('phase_suggestions')
          .delete()
          .eq('crop_cycle_id', cycleId)
          .eq('status', 'pending');

        const { data: pendingPhaseProposals } = await supabase
          .from('plan_proposals')
          .select('id, proposal_data')
          .eq('crop_cycle_id', cycleId)
          .eq('status', 'pending');

        const pendingPhaseProposalIds = (pendingPhaseProposals || [])
          .filter((proposal) => {
            const proposalData = proposal.proposal_data as Record<string, unknown> | null;
            return proposalData?.proposalType === 'phase_suggestion';
          })
          .map((proposal) => proposal.id);

        if (pendingPhaseProposalIds.length > 0) {
          await supabase
            .from('plan_proposals')
            .delete()
            .in('id', pendingPhaseProposalIds);
        }
      }
    }
    if (!updatedCycle) {
      const existing = cycles.find((cycle) => cycle.id === cycleId);
      if (!existing) return;
      updatedCycle = { ...existing, ...updates };
    }
    setCycles((prev) => prev.map((cycle) => cycle.id === cycleId ? updatedCycle! : cycle));
    showToast('success', 'Data siklus budidaya diperbarui.');
  };

  const handleUpdateCycleStage = async (cycleId: string, stage: GrowthStage) => {
    setCycles((prev) =>
      prev.map((c) =>
        c.id === cycleId ? { ...c, current_growth_stage: stage } : c
      )
    );

    if (!user.isDemo) {
      try {
        await updateCropCycleStageApi(cycleId, stage, false);
      } catch {
        if (supabase) {
          await supabase
            .from('crop_cycles')
            .update({ current_growth_stage: stage })
            .eq('id', cycleId);
        }
      }
    }
    showToast('success', 'Fase pertumbuhan padi diperbarui.');
  };

  const handleAddTask = async (newTask: Omit<FarmTask, 'id'>) => {
    if (!user.isDemo) {
      try {
        const created = await createScheduleTaskApi(newTask, false);
        setTasks((prev) => [...prev, created]);
        return;
      } catch {
        if (supabase) {
          const { data: inserted } = await supabase
            .from('farm_tasks')
            .insert(newTask)
            .select('*')
            .single();
          if (inserted) {
            setTasks((prev) => [...prev, inserted as FarmTask]);
            return;
          }
        }
      }
    }
    setTasks((prev) => [...prev, { ...newTask, id: `task-${Date.now()}` }]);
    showToast('success', `Kegiatan "${newTask.title}" ditambahkan ke jadwal.`);
  };

  const handleUpdateTaskStatus = async (
    taskId: string,
    status: TaskStatus,
    completion?: { actualCost: number; scheduledDate: string }
  ) => {
    const currentTask = tasks.find((task) => task.id === taskId);
    if (!currentTask) throw new Error('Kegiatan tidak ditemukan.');
    const updates = {
      status,
      actual_cost: completion?.actualCost ?? currentTask.actual_cost,
      scheduled_date: completion?.scheduledDate ?? currentTask.scheduled_date,
    };

    if (!user.isDemo) {
      try {
        await updateScheduleTaskStatusApi(taskId, status, updates, false);
      } catch (apiError) {
        if (!supabase) throw apiError;
        const { error } = await supabase
            .from('farm_tasks')
            .update(updates)
            .eq('id', taskId);
        if (error) throw new Error(error.message);
      }
    }

    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, ...updates } : task))
    );
    showToast('success', 'Status kegiatan diperbarui.');
  };

  const handleUpdateTask = async (
    taskId: string,
    updates: Pick<FarmTask, 'title' | 'description' | 'task_type' | 'scheduled_date' | 'estimated_cost'>
  ) => {
    const currentTask = tasks.find((task) => task.id === taskId);
    if (!currentTask) throw new Error('Kegiatan tidak ditemukan.');

    let updatedTask: FarmTask = { ...currentTask, ...updates };
    if (!user.isDemo) {
      try {
        updatedTask = await updateScheduleTaskApi(taskId, updates, false);
      } catch (apiError) {
        if (!supabase) throw apiError;
        const { data, error } = await supabase
          .from('farm_tasks')
          .update(updates)
          .eq('id', taskId)
          .select('*')
          .single();
        if (error) throw new Error(error.message);
        updatedTask = data as FarmTask;
      }
    }

    setTasks((prev) => prev.map((task) => task.id === taskId ? updatedTask : task));
    showToast('success', 'Detail kegiatan berhasil diperbarui.');
  };

  const handleDeleteTask = async (taskId: string) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) throw new Error('Kegiatan tidak ditemukan.');

    if (!user.isDemo) {
      try {
        await deleteScheduleTaskApi(taskId, false);
      } catch (apiError) {
        if (!supabase) throw apiError;
        const { data, error } = await supabase
          .from('farm_tasks')
          .delete()
          .eq('id', taskId)
          .select('id')
          .maybeSingle();
        if (error || !data) {
          throw new Error(error?.message || 'Kegiatan tidak ditemukan atau akses ditolak.');
        }
      }
    }

    setTasks((prev) => prev.filter((item) => item.id !== taskId));
    showToast('info', `Kegiatan "${task.title}" dihapus dari jadwal.`);
  };

  const handleUpdateBudget = async (nextBudget: number) => {
    setTotalBudget(nextBudget);
    const activeFarmCycles = selectedFarmId
      ? cycles.filter((c) => c.farm_id === selectedFarmId)
      : cycles;
    const targetCycleId =
      (activeFarmCycles.find((c) => c.status === 'active') ?? activeFarmCycles[0])?.id;

    if (!user.isDemo && targetCycleId) {
      try {
        await updateBudgetApi(targetCycleId, nextBudget, false);
      } catch {
        if (supabase) {
          await supabase.from('farm_budgets').upsert(
            {
              crop_cycle_id: targetCycleId,
              total_budget: nextBudget,
              currency: 'IDR',
            },
            { onConflict: 'crop_cycle_id' }
          );
        }
      }
    }
    showToast('success', 'Batas anggaran budidaya berhasil disimpan.');
  };

  const handleRunAgentPrompt = async (promptText: string): Promise<string> => {
    const activeFarm = farms.find((f) => f.id === selectedFarmId) ?? farms[0];
    const activeFarmCycles = activeFarm
      ? cycles.filter((c) => c.farm_id === activeFarm.id)
      : cycles;
    const activeCycle =
      activeFarmCycles.find((c) => c.status === 'active') ?? activeFarmCycles[0];

    try {
      const response = await runAgentChatApi({
        prompt: promptText,
        farmId: activeFarm?.id,
        cropCycleId: activeCycle?.id,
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
    } catch (err) {
      const apiErrMsg = err instanceof Error ? err.message : String(err);
      const fallback = runLocalAgentFallback({
        prompt: promptText,
        activeFarm,
        activeCycle,
        tasks: activeCycle
          ? tasks.filter((t) => t.crop_cycle_id === activeCycle.id)
          : [],
        totalBudget,
        weather,
      });
      setToolLogs([
        {
          id: `tc-api-err-${Date.now()}`,
          toolName: 'api_agent_chat',
          status: 'failed',
          summary: `Fallback lokal aktif (${apiErrMsg})`,
          durationMs: 1,
        },
        ...fallback.toolLogs,
      ]);
      if (fallback.proposal) {
        setProposal(fallback.proposal);
      }
      return fallback.reply;
    }
  };

  const handleApproveProposal = async (
    notes: string,
    editedChanges?: EditedProposalChange[]
  ) => {
    if (!proposal) return;
    let apiResult: Awaited<ReturnType<typeof approveProposalApi>> | null = null;
    try {
      apiResult = await approveProposalApi({
        proposalId: proposal.id,
        notes,
        isDemo: user.isDemo,
        editedChanges,
      });
    } catch {
      // Fallback to direct Supabase persistence when running Vite without Vercel API server
    }

    if (proposal.proposalType === 'initial_plan') {
      let persistedCycleId = proposal.newCycle?.id || '';
      let activeCycleObj: CropCycle | null = proposal.newCycle
        ? { ...proposal.newCycle, status: 'active' }
        : null;

      // Persist directly to Supabase if /api/* was unavailable and user is logged in
      if (!apiResult && !user.isDemo && supabase && activeCycleObj) {
        const existingCycle = cycles.find((c) => c.id === activeCycleObj?.id);
        if (!existingCycle) {
          const { id: _tempId, ...cyclePayload } = activeCycleObj;
          await supabase
            .from('crop_cycles')
            .update({ status: 'completed' })
            .eq('farm_id', activeCycleObj.farm_id)
            .eq('status', 'active');
          const { data: insertedCycle } = await supabase
            .from('crop_cycles')
            .insert(cyclePayload)
            .select('*')
            .single();
          if (insertedCycle) {
            activeCycleObj = insertedCycle as CropCycle;
            persistedCycleId = activeCycleObj.id;
          }
        } else {
          persistedCycleId = existingCycle.id;
          await supabase
            .from('crop_cycles')
            .update({ status: 'completed' })
            .eq('farm_id', existingCycle.farm_id)
            .eq('status', 'active')
            .neq('id', persistedCycleId);
          await supabase
            .from('crop_cycles')
            .update({ status: 'active' })
            .eq('id', persistedCycleId);
        }

        if (typeof proposal.newBudget === 'number' && persistedCycleId) {
          await supabase.from('farm_budgets').upsert(
            {
              crop_cycle_id: persistedCycleId,
              total_budget: proposal.newBudget,
              currency: 'IDR',
            },
            { onConflict: 'crop_cycle_id' }
          );
        }
      }

      if (activeCycleObj) {
        setCycles((prev) => {
          const exists = prev.some((c) => c.id === activeCycleObj!.id);
          const nextCycles = exists
            ? prev.map((c) => (c.id === activeCycleObj!.id ? activeCycleObj! : c))
            : [activeCycleObj!, ...prev];
          return nextCycles.map((cycle) =>
            cycle.farm_id === activeCycleObj!.farm_id &&
            cycle.id !== activeCycleObj!.id &&
            cycle.status === 'active'
              ? { ...cycle, status: 'completed' as const }
              : cycle
          );
        });
      }

      if (typeof proposal.newBudget === 'number') {
        setTotalBudget(proposal.newBudget);
      }

      let tasksToAdd: FarmTask[] = [];
      if (apiResult?.createdTasks && apiResult.createdTasks.length > 0) {
        tasksToAdd = apiResult.createdTasks;
      } else if (!apiResult && !user.isDemo && supabase && persistedCycleId && proposal.newTasks?.length) {
        const payload = proposal.newTasks.map((t) => ({
          ...t,
          crop_cycle_id: persistedCycleId,
        }));
        const { data: insertedTasks } = await supabase
          .from('farm_tasks')
          .insert(payload)
          .select('*');
        if (insertedTasks) {
          tasksToAdd = insertedTasks as FarmTask[];
        }
      }

      if (tasksToAdd.length === 0) {
        tasksToAdd = (proposal.newTasks || []).map((t, idx) => ({
          ...t,
          crop_cycle_id: persistedCycleId || t.crop_cycle_id,
          id: `task-${Date.now()}-${idx}`,
        }));
      }

      if (tasksToAdd.length > 0) {
        setTasks((prev) => [...prev, ...tasksToAdd]);
      }
    } else {
      const editLookup = new Map(
        (editedChanges || []).map((e) => [e.taskId, e])
      );
      const mergedChanges = proposal.changes.map((c) => {
        const edit = editLookup.get(c.taskId);
        return edit ? { ...c, newDate: edit.newDate, newCost: edit.newCost } : c;
      });

      if (!apiResult && !user.isDemo && supabase) {
        for (const change of mergedChanges) {
          await supabase
            .from('farm_tasks')
            .update({
              scheduled_date: change.newDate,
              estimated_cost: change.newCost,
              status: 'rescheduled',
            })
            .eq('id', change.taskId);
        }
      }

      setTasks((prev) =>
        prev.map((task) => {
          const change = mergedChanges.find((c) => c.taskId === task.id);
          if (!change) return task;
          return {
            ...task,
            scheduled_date: change.newDate,
            estimated_cost: change.newCost,
            status: 'rescheduled',
          };
        })
      );
    }

    setToolLogs((prev) => [
      ...prev,
      {
        id: `tc-save-${Date.now()}`,
        toolName: 'save_schedule',
        status: 'completed',
        summary:
          proposal.proposalType === 'initial_plan'
            ? 'Rencana jadwal lengkap & anggaran disetujui petani dan disimpan ke database.'
            : 'Perubahan jadwal disetujui petani dan disimpan ke database.',
        durationMs: 135,
      },
    ]);

    setProposal((prev) => (prev ? { ...prev, status: 'approved' } : prev));
    showToast('success', 'Usulan disetujui dan jadwal berhasil disimpan.');
  };

  const handleRejectProposal = async (notes: string) => {
    if (!proposal) return;
    try {
      await rejectProposalApi({
        proposalId: proposal.id,
        notes,
        isDemo: user.isDemo,
      });
    } catch {
      // Fallback to local state update when running Vite without Vercel API server
    }
    setProposal((prev) => (prev ? { ...prev, status: 'rejected' } : prev));
    showToast('info', 'Usulan perubahan jadwal ditolak.');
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

  const activeFarm = farms.find((f) => f.id === selectedFarmId) ?? farms[0];
  const activeFarmCycles = activeFarm
    ? cycles.filter((c) => c.farm_id === activeFarm.id)
    : [];
  const activeCycle =
    activeFarmCycles.find((c) => c.status === 'active') ?? activeFarmCycles[0];
  const activeFarmTasks = activeCycle
    ? filteredTasks.filter((t) => t.crop_cycle_id === activeCycle.id)
    : [];

  const pendingProposalCount = proposal?.status === 'pending' ? 1 : 0;

  return (
    <div className="min-h-screen bg-[#f5f6f7] flex">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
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
          <div key={activePage} className="animate-fade-in-up">
            {activePage === 'dashboard' && (
              <DashboardPage
                farms={filteredFarms}
                selectedFarmId={activeFarm?.id ?? ''}
                cycles={cycles}
                tasks={filteredTasks}
                totalBudget={totalBudget}
                weather={weather}
                toolLogs={toolLogs}
                proposal={proposal}
                isLoading={isInitialLoading || isSwitchingFarm}
                onNavigate={setActivePage}
                onSelectFarm={handleSelectFarm}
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
              activeFarm={activeFarm}
              activeCycle={activeCycle}
              tasks={activeFarmTasks}
              onCreateCycle={handleCreateCropCycle}
              onUpdateCycle={handleUpdateCropCycle}
              onUpdateCycleStage={handleUpdateCycleStage}
              onAddTask={handleAddTask}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              isDemo={user.isDemo}
              onSuggestionTaskCreated={(task) => setTasks((prev) => [...prev, task])}
              totalBudget={totalBudget}
            />
          )}
          {activePage === 'weather' && (
            <WeatherPage
              activeFarm={activeFarm}
              weather={weather}
              onRefreshWeather={() => activeFarm && handleSelectFarm(activeFarm.id)}
            />
          )}
          {activePage === 'budget' && (
            <BudgetPage
              activeFarmName={activeFarm?.name}
              activeCycleVariety={activeCycle?.variety}
              totalBudget={totalBudget}
              tasks={activeFarmTasks}
              onUpdateBudget={handleUpdateBudget}
            />
          )}
            {activePage === 'assistant' && (
              <AssistantPage
                isDemo={user.isDemo}
                activeFarmName={activeFarm?.name}
                toolLogs={toolLogs}
                proposal={proposal}
                onRunAgentPrompt={handleRunAgentPrompt}
                onApproveProposal={handleApproveProposal}
                onRejectProposal={handleRejectProposal}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
