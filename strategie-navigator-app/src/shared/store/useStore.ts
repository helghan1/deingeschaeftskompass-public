import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Project, BusinessMetrics, Scenario, SubProject, UUID, Insight } from "../../layers/domain/core/types";
import { SimulationParams } from "../../layers/domain/simulation/types";
import { SimulationEngine } from "../../layers/domain/simulation/engine";
import { db } from "../../layers/data/storage/db";
import { EMPTY_METRICS, SAMPLE_METRICS } from "../../layers/domain/simulation/engine"; // Import EMPTY_METRICS and SAMPLE_METRICS
import { coreInsightEngine } from "../../layers/domain/analytics/insight-engine";
import { industryRegistry } from "../../layers/domain/industries/engine";
import { ToastType } from "../../Toast";

// Utility function for calculating total operational costs (excluding depreciation and financing)
export const getOperationalCosts = (m: BusinessMetrics): number => {
  return (
    (m.personnelCosts || 0) +
    (m.freelancerCosts || 0) +
    (m.rentCosts || 0) +
    (m.marketingCosts || 0) +
    (m.softwareCosts || 0) +
    (m.insuranceCosts || 0) +
    (m.carCosts || 0) +
    (m.travelCosts || 0) +
    (m.legalConsultingCosts || 0) +
    (m.officeSuppliesCosts || 0) +
    (m.otherCosts || 0)
  );
};

interface State {
  activeProject: Project | null;
  projects: Project[];
  isLoading: boolean;
  toast: {
    isVisible: boolean;
    title: string;
    description: string;
    type: ToastType;
    onUndo?: () => void;
  };
  thankYouModal: {
    isVisible: boolean;
  };

  // Simulation State
  activeSimulationParams: SimulationParams;
  comparedScenarioIds: string[];
  activeTab: string;
  setActiveTab: (tab: string) => void; // Add setActiveTab to the store's state
  viewType: "monthly" | "yearly";
  setViewType: (view: "monthly" | "yearly") => void;
  isExpertMode: boolean;
  setIsExpertMode: (val: boolean) => void;
  showToast: (title: string, description: string, type: ToastType, onUndo?: () => void) => void;
  hideToast: () => void;
  showThankYou: () => void;
  hideThankYou: () => void;

  // New History Action
  addHistorySnapshot: (projectId: UUID, metrics: BusinessMetrics, note?: string) => Promise<void>;

  // Actions
  loadProjects: () => Promise<void>;
  createProject: (name: string, industry: Project["industry"]) => Promise<void>;
  setActiveProject: (project: Project | null) => void;
  updateProject: (updates: Partial<Project>) => Promise<void>;
  updateBaseMetrics: (period: string, metrics: BusinessMetrics) => Promise<void>;
  resetBaseMetrics: () => Promise<void>;
  resetProject: () => Promise<void>;
  loadSampleData: () => Promise<void>;
  importProject: (project: Project) => Promise<void>;

  // Simulation Actions
  updateSimulationParams: (params: Partial<SimulationParams>) => void;
  resetSimulation: () => void;
  saveSimulationAsScenario: (name: string) => Promise<void>;
  clearProjectHistory: () => Promise<void>;
  resetActiveSimulationParams: () => void;
  toggleScenarioComparison: (id: string) => void;

  // Sub-Project Actions
  addSubProject: (sub: SubProject) => Promise<void>;
  toggleSubProject: (id: string) => Promise<void>;
  removeSubProject: (id: string) => Promise<void>;
  archiveSubProject: (id: string) => Promise<void>;
  updateSubProject: (id: string, updates: Partial<SubProject>) => Promise<void>;

  // Selectors (Logic computed from state)
  getSimulatedMetrics: (monthIndex: number, customParams?: SimulationParams) => BusinessMetrics | null;
  getYearlyProjection: () => BusinessMetrics | null;
  getYearlyDevelopment: () => { name: string; umsatz: number; gewinn: number }[];
  getInsights: (monthIndex: number) => Insight[];
  getLiquidityProjection: () => {
    month: string;
    liquidity: number;
    profit: number;
    minReserve: number;
    tolerableLoss: number;
  }[];
  getComparisonData: () => { name: string; [key: string]: any }[];
}

export const INITIAL_SIM_PARAMS: SimulationParams = {
  priceChangePercent: 0,
  volumeChangePercent: 0,
  newProductRevenue: 0,
  newProductCosts: 0,
  marketingSpend: 0,
  marketingRevenue: 0,
  personnelChangePercent: 0,
  freelancerCosts: 0,
  newEmployeesCount: 0,
  newEmployeeSalary: 0,
  newEmployeeTrainingHours: 0,
  newEmployeeOverhead: 0,
  rentChangePercent: 0,
  billableHoursChange: 0,
  investments: [],
  vacationMonths: [],
  vacationImpactPercent: 100,
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      activeProject: null,
      projects: [],
      isLoading: false,
      activeSimulationParams: INITIAL_SIM_PARAMS,
      comparedScenarioIds: [],
      activeTab: "dashboard",
      isExpertMode: false,
      toast: {
        isVisible: false,
        title: "",
        description: "",
        type: "info",
      },
      thankYouModal: {
        isVisible: false,
      },
      setActiveTab: (tab) => set({ activeTab: tab }),
      viewType: "monthly",
      setViewType: (view) => set({ viewType: view }),
      setIsExpertMode: (val) => set({ isExpertMode: val }),

      showToast: (title, description, type, onUndo) =>
        set({ toast: { isVisible: true, title, description, type, onUndo } }),

      hideToast: () => set((state) => ({ toast: { ...state.toast, isVisible: false } })),

      showThankYou: () => set({ thankYouModal: { isVisible: true } }),

      hideThankYou: () => set({ thankYouModal: { isVisible: false } }),

      addHistorySnapshot: async (projectId: string, metrics: BusinessMetrics, note?: string) => {
        const project = get().projects.find((p) => p.id === projectId);
        if (!project) return;
        const updated = {
          ...project,
          history: [...(project.history || []), { date: new Date().toISOString(), metrics, note }],
        };
        await db.projects.update(projectId, updated);
        set((state) => ({
          projects: state.projects.map((p) => (p.id === projectId ? updated : p)),
          // Synchronisiere activeProject, falls es das betroffene Projekt ist
          activeProject: state.activeProject?.id === projectId ? updated : state.activeProject,
        }));
      },

      loadProjects: async () => {
        set({ isLoading: true });
        const rawProjects = await db.projects.toArray();
        // Ensure each project has a history array for legacy data
        const projects = rawProjects.map(
          (p) =>
            ({
              ...p,
              history: (p as any).history ? (p as any).history : [],
              subProjects: p.subProjects || [],
              baseMetrics: Object.fromEntries(
                Object.entries(p.baseMetrics || {}).map(([key, m]) => [key, { ...EMPTY_METRICS, ...m }]),
              ),
              scenarios: p.scenarios || [],
            }) as Project,
        );
        set({ projects, isLoading: false });
      },

      createProject: async (name, industry) => {
        const newProject: Project = {
          id: crypto.randomUUID(),
          name,
          industry,
          baseMetrics: { Current: { ...EMPTY_METRICS } }, // Use EMPTY_METRICS
          subProjects: [],
          scenarios: [
            {
              id: crypto.randomUUID(),
              name: "Basis-Szenario",
              type: "base",
              params: INITIAL_SIM_PARAMS,
              isActive: true,
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          history: [],
        };

        try {
          await db.projects.add(newProject);
          set((state) => ({
            projects: [...state.projects, newProject],
            activeProject: state.activeProject || newProject,
          }));
        } catch (err) {
          console.error("Failed to save project to DB, using memory fallback", err);
          set((state) => ({
            projects: [...state.projects, newProject],
            activeProject: state.activeProject || newProject,
          }));
        }
      },

      setActiveProject: (project) => set({ activeProject: project }),

      updateProject: async (updates: Partial<Project>) => {
        const { activeProject } = get();
        if (!activeProject) return;

        const updatedProject = {
          ...activeProject,
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        await db.projects.put(updatedProject);
        set((state) => ({
          activeProject: updatedProject,
          projects: state.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
        }));
      },

      updateBaseMetrics: async (period, metrics) => {
        const { activeProject } = get();
        if (!activeProject) return;

        const updatedProject = {
          ...activeProject,
          baseMetrics: {
            ...activeProject.baseMetrics,
            [period]: metrics,
          },
          updatedAt: new Date().toISOString(),
          // Append to history
          history: [...(activeProject.history || []), { date: new Date().toISOString(), metrics }],
        };

        await db.projects.put(updatedProject);
        set((state) => ({
          activeProject: updatedProject,
          projects: state.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
        }));
      },

      importProject: async (project: Project) => {
        // Speichere oder aktualisiere das Projekt in der IndexedDB
        await db.projects.put(project);
        set((state) => ({
          projects: state.projects.find((p) => p.id === project.id)
            ? state.projects.map((p) => (p.id === project.id ? project : p))
            : [...state.projects, project],
          activeProject: project,
        }));
      },

      resetProject: async () => {
        const { activeProject } = get();
        if (!activeProject) return;

        const resetProjectData: Project = {
          ...activeProject,
          baseMetrics: { Current: { ...EMPTY_METRICS } },
          subProjects: [],
          scenarios: [
            {
              id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15),
              name: "Basis-Szenario",
              type: "base",
              params: INITIAL_SIM_PARAMS,
              isActive: true,
            },
          ],
          history: [],
          updatedAt: new Date().toISOString(),
        };

        await db.projects.put(resetProjectData);
        set((state) => ({
          activeProject: resetProjectData,
          projects: state.projects.map((p) => (p.id === activeProject.id ? resetProjectData : p)),
          activeSimulationParams: INITIAL_SIM_PARAMS,
          comparedScenarioIds: [],
        }));
      },

      loadSampleData: async () => {
        const { activeProject } = get();
        if (!activeProject) return;

        const sampleMetrics: BusinessMetrics = { ...SAMPLE_METRICS }; // Use SAMPLE_METRICS

        const updatedProject = {
          ...activeProject,
          baseMetrics: {
            ...activeProject.baseMetrics,
            ["Current"]: sampleMetrics,
          },
          industry: "SERVICE_OFFLINE" as Project["industry"],
          updatedAt: new Date().toISOString(),
        };

        await db.projects.put(updatedProject);
        set((state) => ({
          activeProject: updatedProject,
          projects: state.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
        }));
        get().setActiveTab("dashboard"); // Switch to dashboard after loading sample data
      },

      resetBaseMetrics: async () => {
        const { activeProject } = get();
        if (!activeProject) return;

        const emptyMetrics = {
          ...EMPTY_METRICS,
        };

        const updatedProject = {
          ...activeProject,
          baseMetrics: {
            ...activeProject.baseMetrics,
            ["Current"]: emptyMetrics,
          },
          updatedAt: new Date().toISOString(),
        };

        await db.projects.put(updatedProject);
        set((state) => ({
          activeProject: updatedProject,
          projects: state.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
        }));
      },

      addSubProject: async (sub) => {
        const { activeProject } = get();
        if (!activeProject) return;
        const updated = { ...activeProject, subProjects: [...activeProject.subProjects, sub] };
        await db.projects.put(updated);
        set((state) => ({
          activeProject: updated,
          projects: state.projects.map((p) => (p.id === updated.id ? updated : p)),
        }));
      },

      toggleSubProject: async (id) => {
        const { activeProject } = get();
        if (!activeProject) return;
        const updated = {
          ...activeProject,
          subProjects: activeProject.subProjects.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)),
        };
        await db.projects.put(updated);
        set((state) => ({
          activeProject: updated,
          projects: state.projects.map((p) => (p.id === updated.id ? updated : p)),
        }));
      },

      removeSubProject: async (id) => {
        const { activeProject } = get();
        if (!activeProject) return;
        const updated = {
          ...activeProject,
          subProjects: activeProject.subProjects.filter((s) => s.id !== id),
        };
        await db.projects.put(updated);
        set((state) => ({
          activeProject: updated,
          projects: state.projects.map((p) => (p.id === updated.id ? updated : p)),
        }));
      },

      archiveSubProject: async (id) => {
        const { activeProject, getSimulatedMetrics, addHistorySnapshot } = get();
        if (!activeProject) return;

        const sub = activeProject.subProjects.find((s) => s.id === id);
        if (!sub) return;

        // Erstelle einen Snapshot des IST-Zustands bevor das Projekt entfernt wird
        const currentMetrics = getSimulatedMetrics(0);
        if (currentMetrics) {
          await addHistorySnapshot(
            activeProject.id,
            currentMetrics,
            `Projekt-Abschluss: ${sub.name} (Laufzeit: ${sub.durationMonths} Mon.)`,
          );
        }

        const updated = {
          ...activeProject,
          subProjects: activeProject.subProjects.filter((s) => s.id !== id),
        };
        await db.projects.put(updated);
        set((state) => ({
          activeProject: updated,
          projects: state.projects.map((p) => (p.id === updated.id ? updated : p)),
        }));
      },

      updateSubProject: async (id, updates) => {
        const { activeProject } = get();
        if (!activeProject) return;
        const updated = {
          ...activeProject,
          subProjects: activeProject.subProjects.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        };
        await db.projects.put(updated);
        set((state) => ({
          activeProject: updated,
          projects: state.projects.map((p) => (p.id === updated.id ? updated : p)),
        }));
      },

      updateSimulationParams: (params) => {
        set((state) => ({
          activeSimulationParams: { ...state.activeSimulationParams, ...params },
        }));
      },

      resetSimulation: () => set({ activeSimulationParams: INITIAL_SIM_PARAMS }),

      saveSimulationAsScenario: async (name) => {
        const { activeProject, activeSimulationParams } = get();
        if (!activeProject) return;

        const newScenario: Scenario = {
          id: crypto.randomUUID(),
          name,
          type: "custom",
          params: activeSimulationParams,
          isActive: false,
        };

        const updatedProject = {
          ...activeProject,
          scenarios: [...activeProject.scenarios, newScenario],
          updatedAt: new Date().toISOString(),
        };

        await db.projects.put(updatedProject);
        set((state) => ({
          activeProject: updatedProject,
          projects: state.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
        }));
      },

      clearProjectHistory: async () => {
        const { activeProject } = get();
        if (!activeProject) return;

        // Filter out all scenarios except the 'base' one
        const updatedScenarios = activeProject.scenarios.filter((s) => s.type === "base");

        const updatedProject = {
          ...activeProject,
          history: [], // Clear history
          scenarios: updatedScenarios, // Keep only base scenario
          updatedAt: new Date().toISOString(),
        };

        try {
          await db.projects.update(activeProject.id, updatedProject);
          set((state) => ({
            activeProject: updatedProject,
            projects: state.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
          }));
        } catch (error) {
          console.error("Fehler beim Bereinigen der Projektdaten in IndexedDB:", error);
        }
      },

      resetActiveSimulationParams: () => {
        set({
          activeSimulationParams: INITIAL_SIM_PARAMS,
        });
      },

      toggleScenarioComparison: (id) => {
        set((state) => ({
          comparedScenarioIds: state.comparedScenarioIds.includes(id)
            ? state.comparedScenarioIds.filter((sid) => sid !== id)
            : [...state.comparedScenarioIds, id],
        }));
      },

      getSimulatedMetrics: (monthIndex, customParams) => {
        const { activeProject, activeSimulationParams } = get();
        if (!activeProject || !activeProject.baseMetrics["Current"]) return null;

        return SimulationEngine.simulateMonth(
          activeProject.baseMetrics["Current"],
          customParams || activeSimulationParams,
          activeProject.subProjects,
          monthIndex,
        );
      },

      getYearlyProjection: () => {
        const { getSimulatedMetrics } = get();
        const monthlyMetrics = [];
        for (let i = 0; i < 12; i++) {
          const m = getSimulatedMetrics(i);
          if (m) monthlyMetrics.push(m);
        }
        if (monthlyMetrics.length === 0) return null;
        return SimulationEngine.aggregateYear(monthlyMetrics);
      },

      getYearlyDevelopment: () => {
        const { getSimulatedMetrics } = get();
        const months = ["Jan", "Feb", "Mrz", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
        return months.map((month, i) => {
          const metrics = getSimulatedMetrics(i);
          return {
            name: month,
            umsatz: metrics?.revenue || 0,
            gewinn: (metrics?.revenue || 0) - ((metrics?.fixedCosts || 0) + (metrics?.variableCosts || 0)),
          };
        });
      },

      getInsights: (monthIndex) => {
        const { activeProject, viewType, getSimulatedMetrics, getYearlyProjection } = get();
        if (!activeProject || !activeProject.baseMetrics["Current"]) return [];

        const current = activeProject.baseMetrics["Current"];

        // Determine which metrics to analyze based on the current view type
        const simulated =
          viewType === "yearly" ? getYearlyProjection() || undefined : getSimulatedMetrics(monthIndex) || undefined;

        // Core insights
        const coreInsightsRaw = coreInsightEngine.generateInsights(current, simulated);

        // Industry specific insights
        const engine = industryRegistry.getEngine(activeProject.industry);
        const industryInsightsRaw = engine ? engine.generateInsights(simulated || current) : [];

        const mapAnalyticsInsight = (insight: any): Insight => ({
          text: insight.description || insight.title,
          type: insight.severity === "critical" ? "critical" : insight.severity === "warning" ? "warning" : insight.severity === "success" ? "success" : "info",
          category: insight.category,
          label: insight.title,
        });

        const coreInsights = coreInsightsRaw.map(mapAnalyticsInsight);
        const industryInsights = industryInsightsRaw.map(mapAnalyticsInsight);

        // Automated plausibility checks (e.g. unrealistic hours or missing costs)
        const plausibilityIssues = SimulationEngine.checkPlausibility(simulated || current, activeProject.industry);
        const plausibilityInsights: Insight[] = plausibilityIssues.map((issue) => ({
          text: issue.message,
          type: issue.level === "critical" ? "critical" : "warning",
          category: "plausibility",
          label: "Hinweis",
        }));

        return [...coreInsights, ...industryInsights, ...plausibilityInsights];
      },

      getLiquidityProjection: () => {
        const { activeProject, activeSimulationParams } = get();
        if (!activeProject || !activeProject.baseMetrics["Current"]) return [];

        return SimulationEngine.projectLiquidity(
          activeProject.baseMetrics["Current"],
          activeSimulationParams,
          activeProject.subProjects.filter((sp) => sp.isActive), // Only consider active sub-projects
          activeProject.baseMetrics["Current"].bankBalance,
          activeProject.industry,
        );
      },

      getComparisonData: () => {
        const { activeProject, comparedScenarioIds, getSimulatedMetrics } = get();
        if (!activeProject || !activeProject.baseMetrics["Current"]) return [];

        const baseMetrics = activeProject.baseMetrics["Current"];
        const baseProfit = baseMetrics.revenue - (baseMetrics.fixedCosts + baseMetrics.variableCosts);

        const data = [{ name: "Basis", umsatz: baseMetrics.revenue, gewinn: baseProfit, type: "Basis" }];

        comparedScenarioIds.forEach((id) => {
          const scenario = activeProject.scenarios.find((s) => s.id === id);
          if (scenario) {
            const metrics = getSimulatedMetrics(0, scenario.params);
            if (metrics) {
              data.push({
                name: scenario.name,
                umsatz: metrics.revenue,
                gewinn: metrics.revenue - (metrics.fixedCosts + metrics.variableCosts),
                type: "Simulation",
              });
            }
          }
        });

        return data;
      },
    }),
    {
      name: "dgk_app_settings", // Zentraler Key im LocalStorage
      partialize: (state) => ({
        // Nur diese Felder persistieren, keine Funktionen oder Projektdaten (da diese in IndexedDB liegen)
        isExpertMode: state.isExpertMode,
        viewType: state.viewType,
        activeTab: state.activeTab,
      }),
    },
  ),
);
