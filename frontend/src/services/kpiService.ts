import { api } from './api';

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

interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export const kpiService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    activo?: boolean;
    categoria_id?: number;
  }) => {
    // La API devuelve { success: true, data: { items: [], pagination: {} } }
    const response = await api.get<{ success: boolean; data: PaginatedResponse<KPI> }>('/kpis', { params });
    return response.data.data; // Retorna { items: [], pagination: {} }
  },

  getById: async (id: number) => {
    const response = await api.get<{ data: KPI }>(`/kpis/${id}`);
    return response.data;
  },

  create: async (data: Partial<KPI>) => {
    const response = await api.post('/kpis', data);
    return response.data;
  },

  update: async (id: number, data: Partial<KPI>) => {
    const response = await api.put(`/kpis/${id}`, data);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/kpis/${id}`);
    return response.data;
  },

  getValues: async (id: number, params: {
    fecha_inicio: string;
    fecha_fin: string;
    unidad_id?: number;
    categoria_id?: number;
    agrupacion?: string;
  }) => {
    const response = await api.get<{
      success: boolean;
      data: {
        kpi: KPI;
        periodo: { fecha_inicio: string; fecha_fin: string };
        valores: KPIValue[];
        totales: { valor: number; meta: number; variacion_promedio: number };
      }
    }>(`/kpis/${id}/valores`, { params });
    return response.data.data;
  }
};
