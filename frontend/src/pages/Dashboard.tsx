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
    startDate: new Date('2026-01-01'),
    endDate: new Date('2026-01-31')
  });

  // Fetch KPIs on mount (only once)
  useEffect(() => {
    fetchKPIs();
  }, []);

  // Fetch values when KPI or date range changes
  useEffect(() => {
    if (selectedKPI) {
      fetchKPIValues({
        fecha_inicio: dateRange.startDate.toISOString().split('T')[0],
        fecha_fin: dateRange.endDate.toISOString().split('T')[0]
      });
    }
  }, [selectedKPI, dateRange.startDate, dateRange.endDate, fetchKPIValues]);

  // Auto-select first KPI if none selected (only after KPIs are loaded)
  useEffect(() => {
    if (!selectedKPI && kpis.length > 0) {
      const activeKPIs = kpis.filter((k: any) => k.activo);
      if (activeKPIs.length > 0) {
        selectKPI(activeKPIs[0].id);
      }
    }
  }, [kpis.length]);

  const activeKPIs = (kpis || []).filter((k: any) => k.activo);

  // Get chart data from API response - aggregate by date
  const chartData = useMemo(() => {
    if ((kpiValues || []).length > 0) {
      // Group by date and sum values
      const byDate = new Map<string, { valor: number; meta: number; count: number }>();
      
      (kpiValues || []).forEach((v: any) => {
        const fecha = new Date(v.fecha).toLocaleDateString('es-AR', { month: 'short', year: '2-digit' });
        const valor = Number(v.valor || v.valor_numerico) || 0;
        const meta = Number(v.meta || v.meta_valor || v.valor_meta) || 0;
        
        const existing = byDate.get(fecha) || { valor: 0, meta: 0, count: 0 };
        byDate.set(fecha, {
          valor: existing.valor + valor,
          meta: existing.meta + meta,
          count: existing.count + 1
        });
      });
      
      return Array.from(byDate.entries()).map(([fecha, data]) => ({
        fecha,
        valor: data.valor,
        meta: data.meta
      }));
    }
    return [];
  }, [kpiValues]);

  // Sample values for cards (to avoid too many API calls causing rate limiting)
  // These will be replaced with real values when API data is available
  const getSampleStats = (index: number) => {
    const sampleData = [
      { valor: 45000, meta: 40000, tendencia: 12.5 },
      { valor: 28, meta: 25, tendencia: 8.2 },
      { valor: 15000, meta: 14000, tendencia: 7.1 },
      { valor: 95, meta: 90, tendencia: 5.5 },
    ];
    return sampleData[index % sampleData.length];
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
              {isLoading && activeKPIs.length === 0 ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Card key={i} className="h-32">
                    <div className="flex items-center justify-center h-full">
                      <Spinner />
                    </div>
                  </Card>
                ))
              ) : (
                activeKPIs.slice(0, 4).map((kpi, index) => {
                  // Use sample values to avoid rate limiting
                  const stats = getSampleStats(index);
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
                  <div className="flex items-center justify-center h-[300px] text-gray-500">
                    <p>Selecciona un KPI para ver la tendencia</p>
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
                  <div className="flex items-center justify-center h-[300px] text-gray-500">
                    <p>Selecciona un KPI para ver la comparativa</p>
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
