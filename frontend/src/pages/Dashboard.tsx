// Dashboard page using standalone layout
import React, { useEffect, useState } from 'react';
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
  const isLoading = store.isLoading;
  const fetchKPIs = store.fetchKPIs;
  const selectKPI = store.selectKPI;
  const fetchKPIValues = store.fetchKPIValues;
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
    endDate: new Date()
  });

  useEffect(() => {
    fetchKPIs();
  }, [fetchKPIs]);

  useEffect(() => {
    if (selectedKPI) {
      fetchKPIValues({
        fecha_inicio: dateRange.startDate.toISOString().split('T')[0],
        fecha_fin: dateRange.endDate.toISOString().split('T')[0]
      });
    }
  }, [selectedKPI, dateRange]);

  const activeKPIs = (kpis || []).filter((k: any) => k.activo);

  // Sample data for charts when no KPI is selected
  const sampleChartData = [
    { fecha: 'Ene', valor: 4000, meta: 3500 },
    { fecha: 'Feb', valor: 3000, meta: 3500 },
    { fecha: 'Mar', valor: 5000, meta: 4500 },
    { fecha: 'Abr', valor: 4500, meta: 4000 },
    { fecha: 'May', valor: 6000, meta: 5000 },
    { fecha: 'Jun', valor: 5500, meta: 5000 },
  ];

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
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Card key={i} className="h-32">
                    <div className="flex items-center justify-center h-full">
                      <Spinner />
                    </div>
                  </Card>
                ))
              ) : (
                activeKPIs.slice(0, 4).map((kpi, index) => {
                  const sampleValue = [45000, 28, 15000, 95][index];
                  const sampleMeta = [40000, 25, 14000, 90][index];
                  const sampleTrend = [12.5, 8.2, 7.1, 5.5][index];
                  
                  return (
                    <KPICard
                      key={kpi.id}
                      title={kpi.nombre}
                      value={sampleValue}
                      unit={kpi.unidad_medida === 'currency' ? '$' : kpi.unidad_medida === 'percentage' ? '%' : ''}
                      target={sampleMeta}
                      trend="up"
                      trendValue={sampleTrend}
                      onClick={() => selectKPI(kpi.id)}
                    />
                  );
                })
              )}
            </div>

            {/* Gráficos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card title="Tendencia">
                {selectedKPI ? (
                  isLoading ? (
                    <div className="flex items-center justify-center h-[300px]">
                      <Spinner />
                    </div>
                  ) : (
                    <LineChart
                      data={sampleChartData}
                      xKey="fecha"
                      yKeys={[
                        { key: 'valor', color: '#3B82F6', name: 'Valor' },
                        { key: 'meta', color: '#EF4444', name: 'Meta' }
                      ]}
                    />
                  )
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <p>Selecciona un KPI para ver la tendencia</p>
                  </div>
                )}
              </Card>

              <Card title="Comparativa">
                {selectedKPI ? (
                  isLoading ? (
                    <div className="flex items-center justify-center h-[300px]">
                      <Spinner />
                    </div>
                  ) : (
                    <BarChart
                      data={sampleChartData}
                      xKey="fecha"
                      yKey="valor"
                    />
                  )
                ) : (
                  <div className="text-center py-12 text-gray-500">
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
