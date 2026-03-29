// Dashboard page using standalone layout
import React, { useEffect, useState, useMemo } from 'react';
import { useKPIStore } from '@/store/kpiStore';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { KPICard } from '@/components/dashboard/KPICard';
import { DateRangePicker } from '@/components/dashboard/DateRangePicker';
import { Card } from '@/components/common/Card';
import { LineChart } from '@/components/charts/LineChart';
import { BarChart } from '@/components/charts/BarChart';
import { Spinner } from '@/components/common/Spinner';
import { api } from '@/services/api';

const Dashboard: React.FC = () => {
  const store = useKPIStore();
  const kpis = store.kpis;
  const selectedKPI = store.selectedKPI;
  const kpiValues = store.kpiValues;
  const isLoading = store.isLoading;
  const fetchKPIs = store.fetchKPIs;
  const selectKPI = store.selectKPI;
  const fetchKPIValues = store.fetchKPIValues;
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
    endDate: new Date()
  });

  // Fetch KPIs on mount
  useEffect(() => {
    fetchKPIs();
  }, [fetchKPIs]);

  // Fetch values when KPI or date range changes
  useEffect(() => {
    if (selectedKPI) {
      fetchKPIValues({
        fecha_inicio: dateRange.startDate.toISOString().split('T')[0],
        fecha_fin: dateRange.endDate.toISOString().split('T')[0]
      });
    }
  }, [selectedKPI, dateRange, fetchKPIValues]);

  // Auto-select first KPI if none selected
  useEffect(() => {
    if (!selectedKPI && kpis.length > 0) {
      const activeKPIs = kpis.filter((k: any) => k.activo);
      if (activeKPIs.length > 0) {
        selectKPI(activeKPIs[0].id);
      }
    }
  }, [kpis, selectedKPI, selectKPI]);

  const activeKPIs = (kpis || []).filter((k: any) => k.activo);

  // Get chart data from API response
  const chartData = useMemo(() => {
    if (kpiValues.length > 0) {
      return kpiValues.map((v: any) => ({
        fecha: new Date(v.fecha).toLocaleDateString('es-AR', { month: 'short', year: '2-digit' }),
        valor: Number(v.valor) || 0,
        meta: Number(v.meta || v.meta_valor) || 0
      }));
    }
    return [];
  }, [kpiValues]);

  // Get KPI values for cards (fetch recent values for each KPI)
  const [kpiStats, setKpiStats] = useState<Record<number, { valor: number; meta: number; tendencia: number }>>({});

  useEffect(() => {
    const fetchKPIStats = async () => {
      const token = localStorage.getItem('token');
      const stats: Record<number, { valor: number; meta: number; tendencia: number }> = {};
      
      for (const kpi of activeKPIs.slice(0, 4)) {
        try {
          const fechaFin = new Date();
          const fechaInicio = new Date();
          fechaInicio.setDate(fechaInicio.getDate() - 30);
          
          const response = await api.get(`/kpis/${kpi.id}/valores`, {
            params: {
              fecha_inicio: fechaInicio.toISOString().split('T')[0],
              fecha_fin: fechaFin.toISOString().split('T')[0],
            },
            headers: { Authorization: `Bearer ${token}` }
          });
          
          const valores = response.data.data?.valores || [];
          if (valores.length > 0) {
            const latest = valores[valores.length - 1];
            const first = valores[0];
            const valorActual = Number(latest.valor) || 0;
            const valorAnterior = Number(first.valor) || valorActual;
            const meta = Number(latest.meta || latest.meta_valor) || 0;
            const tendencia = valorAnterior > 0 
              ? ((valorActual - valorAnterior) / valorAnterior) * 100 
              : 0;
            
            stats[kpi.id] = { valor: valorActual, meta, tendencia };
          } else {
            stats[kpi.id] = { valor: 0, meta: 0, tendencia: 0 };
          }
        } catch (error) {
          stats[kpi.id] = { valor: 0, meta: 0, tendencia: 0 };
        }
      }
      
      setKpiStats(stats);
    };
    
    if (activeKPIs.length > 0) {
      fetchKPIStats();
    }
  }, [kpis]);

  const formatValue = (value: number, unit: string) => {
    if (unit === 'currency') {
      return value.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
    } else if (unit === 'percentage') {
      return `${value.toFixed(1)}%`;
    }
    return value.toLocaleString('es-AR');
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header title="Dashboard" />
        <main className="flex-1 p-6">
          <div className="space-y-6">
            {/* Header con filtros */}
            <div className="flex flex-wrap items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-900">Dashboard de KPIs</h1>
              <div className="flex-1" />
              <DateRangePicker
                value={dateRange}
                onChange={setDateRange}
              />
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {isLoading && Object.keys(kpiStats).length === 0 ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Card key={i} className="h-32">
                    <div className="flex items-center justify-center h-full">
                      <Spinner />
                    </div>
                  </Card>
                ))
              ) : (
                activeKPIs.slice(0, 4).map((kpi) => {
                  const stats = kpiStats[kpi.id] || { valor: 0, meta: 0, tendencia: 0 };
                  const unit = kpi.unidad_medida;
                  
                  return (
                    <KPICard
                      key={kpi.id}
                      title={kpi.nombre}
                      value={stats.valor}
                      unit={unit === 'currency' ? '$' : unit === 'percentage' ? '%' : ''}
                      target={stats.meta}
                      trend={stats.tendencia >= 0 ? 'up' : 'down'}
                      trendValue={Math.abs(stats.tendencia)}
                      onClick={() => selectKPI(kpi.id)}
                    />
                  );
                })
              )}
            </div>

            {/* Gráficos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card title="Tendencia">
                {isLoading ? (
                  <div className="flex items-center justify-center h-[300px]">
                    <Spinner />
                  </div>
                ) : chartData.length > 0 ? (
                  <LineChart
                    data={chartData}
                    xKey="fecha"
                    yKeys={[
                      { key: 'valor', color: '#3B82F6', name: 'Valor' },
                      { key: 'meta', color: '#EF4444', name: 'Meta' }
                    ]}
                  />
                ) : (
                  <div className="flex items-center justify-center h-[300px]">
                    <p className="text-gray-500">Cargando datos...</p>
                  </div>
                )}
              </Card>

              <Card title="Comparativa">
                {isLoading ? (
                  <div className="flex items-center justify-center h-[300px]">
                    <Spinner />
                  </div>
                ) : chartData.length > 0 ? (
                  <BarChart
                    data={chartData}
                    xKey="fecha"
                    yKey="valor"
                  />
                ) : (
                  <div className="flex items-center justify-center h-[300px]">
                    <p className="text-gray-500">Cargando datos...</p>
                  </div>
                )}
              </Card>
            </div>

            {/* Lista de KPIs disponibles */}
            <Card title="KPIs Disponibles">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeKPIs.map((kpi) => (
                  <button
                    key={kpi.id}
                    onClick={() => selectKPI(kpi.id)}
                    className={`p-4 rounded-lg border transition-all text-left ${
                      selectedKPI?.id === kpi.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                    }`}
                  >
                    <h3 className="font-medium text-gray-900">{kpi.nombre}</h3>
                    <p className="text-sm text-gray-500 mt-1">{kpi.codigo}</p>
                    <span className="inline-block mt-2 px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded">
                      {kpi.unidad_medida}
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
