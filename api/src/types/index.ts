export interface User {
  id: number;
  email: string;
  nombre: string;
  unidad_operativa_id: number | null;
  rol: 'admin' | 'user' | 'viewer';
  activo: boolean;
}

export interface TokenPayload {
  sub: number;
  email: string;
  unidad_operativa_id: number | null;
  rol: string;
}

export interface KPI {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  formula: string;
  unidad_medida: string;
  tipo_grafico_default: string;
  categoria_id: number | null;
  fuente_datos: string | null;
  activo: boolean;
}

export interface KPIValue {
  fecha: string;
  valor: number;
  meta: number | null;
  unidad: string | null;
  variacion: number | null;
}

export interface Unidad {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  padre_id: number | null;
  nivel: number;
  activo: boolean;
}

export interface ETLLog {
  id: number;
  nombre_proceso: string;
  fuente_datos: string | null;
  fecha_inicio: Date;
  fecha_fin: Date | null;
  registros_leidos: number;
  registros_insertados: number;
  registros_actualizados: number;
  errores: string | null;
  estado: 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}
