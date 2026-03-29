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

interface KPIState {
  kpis: KPI[];
  selectedKPI: KPI | null;
  kpiValues: KPIValue[];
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
}

export const useKPIStore = create<KPIState>((set, get) => ({
  kpis: [],
  selectedKPI: null,
  kpiValues: [],
  isLoading: false,
  error: null,

  fetchKPIs: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await kpiService.getAll();
      set({ kpis: response?.items || [], isLoading: false });
    } catch (error: any) {
      console.error('Error fetching KPIs:', error);
      set({ error: error.message, kpis: [], isLoading: false });
    }
  },

  selectKPI: (id) => {
    const kpi = get().kpis.find((k) => k.id === id);
    set({ selectedKPI: kpi || null });
  },

  fetchKPIValues: async (params) => {
    const { selectedKPI } = get();
    if (!selectedKPI) return;
    
    set({ isLoading: true, error: null });
    try {
      const response = await kpiService.getValues(selectedKPI.id, params);
      set({ kpiValues: response.valores, isLoading: false });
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
