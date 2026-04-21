import { create } from 'zustand';
import { kpiService } from '@/services/kpiService';

interface KPI {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  formula: string;
  unidad_medida: string;
  tipo_grafico_default: string;
  activo: boolean;
}

interface KPIValue {
  fecha: string;
  valor: number;
  meta?: number;
  unidad?: string;
  variacion?: number;
}

interface KPIStats {
  valor: number;
  meta: number;
  variacion: number;
}

const DEFAULT_FECHA_INICIO = '2026-01-01';
const DEFAULT_FECHA_FIN = '2026-03-31';

interface KPIState {
  kpis: KPI[];
  selectedKPI: KPI | null;
  kpiValues: KPIValue[];
  kpiStats: Record<number, KPIStats>; // Stats por KPI ID
  isLoading: boolean;
  error: string | null;
  
  fetchKPIs: () => Promise<void>;
  selectKPI: (id: number) => void;
  fetchKPIValues: (params: {
    fecha_inicio: string;
    fecha_fin: string;
    unidad_id?: number;
    agrupacion?: string;
  }) => Promise<void>;
  createKPI: (data: Partial<KPI>) => Promise<void>;
  updateKPI: (id: number, data: Partial<KPI>) => Promise<void>;
  deleteKPI: (id: number) => Promise<void>;
  getKPIStats: (kpiId: number) => KPIStats | null;
}

export const useKPIStore = create<KPIState>((set, get) => ({
  kpis: [],
  selectedKPI: null,
  kpiValues: [],
  kpiStats: {},
  isLoading: false,
  error: null,

  fetchKPIs: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await kpiService.getAll();
      const kpisData = response?.items || [];
      set({ kpis: kpisData, isLoading: false });
      
      // Obtener stats de los primeros 4 KPIs
      const activeKPIs = kpisData.filter((k: KPI) => k.activo).slice(0, 4);
      const nuevosStats: Record<number, KPIStats> = {};
      
      for (const kpi of activeKPIs) {
        try {
          const valuesResponse = await kpiService.getValues(kpi.id, {
            fecha_inicio: DEFAULT_FECHA_INICIO,
            fecha_fin: DEFAULT_FECHA_FIN
          });
          nuevosStats[kpi.id] = {
            valor: valuesResponse.totales.valor,
            meta: valuesResponse.totales.meta,
            variacion: valuesResponse.totales.variacion_promedio || 0
          };
        } catch (e) {
          console.error(`Error fetching values for KPI ${kpi.id}:`, e);
        }
      }
      
      set({ kpiStats: nuevosStats });
    } catch (error: any) {
      console.error('Error fetching KPIs:', error);
      set({ error: error.message, kpis: [], isLoading: false });
    }
  },

  getKPIStats: (kpiId: number) => {
    return get().kpiStats[kpiId] || null;
  },

  selectKPI: (id) => {
    const kpi = get().kpis.find((k) => k.id === id);
    set({ selectedKPI: kpi || null });
  },

  fetchKPIValues: async (params) => {
    const { selectedKPI, kpiStats } = get();
    if (!selectedKPI) return;
    
    set({ isLoading: true, error: null });
    try {
      const response = await kpiService.getValues(selectedKPI.id, params);
      
      // Guardar stats del KPI
      const nuevosStats = {
        ...kpiStats,
        [selectedKPI.id]: {
          valor: response.totales.valor,
          meta: response.totales.meta,
          variacion: response.totales.variacion_promedio || 0
        }
      };
      
      set({ kpiValues: response.valores, kpiStats: nuevosStats, isLoading: false });
    } catch (error: any) {
      console.error('Error fetching KPI values:', error);
      set({ error: error.message, isLoading: false });
    }
  },

  createKPI: async (data) => {
    set({ isLoading: true, error: null });
    try {
      await kpiService.create(data);
      await get().fetchKPIs();
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  updateKPI: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      await kpiService.update(id, data);
      await get().fetchKPIs();
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteKPI: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await kpiService.delete(id);
      await get().fetchKPIs();
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  }
}));
