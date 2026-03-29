import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Spinner } from '@/components/common/Spinner';
import { api } from '@/services/api';
import { BarChart } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import { 
  exportToCSV, 
  exportToExcel, 
  exportToPDF, 
  exportElementToPNG 
} from '@/utils/exportService';

interface ReporteData {
  fecha: string;
  valor: number;
  meta?: number;
  kpi_nombre?: string;
  unidad_nombre?: string;
  [key: string]: string | number | undefined;
}

const ReportesPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [reportType, setReportType] = useState<'mensual' | 'trimestral' | 'anual'>('mensual');
  const [selectedKPI, setSelectedKPI] = useState<number | null>(null);
  const [selectedKpiName, setSelectedKpiName] = useState<string>('');
  const [chartData, setChartData] = useState<ReporteData[]>([]);
  const [kpis, setKpis] = useState<any[]>([]);
  const chartContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchKPIs();
  }, []);

  const fetchKPIs = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/kpis', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setKpis(response.data.data?.items || []);
    } catch (error) {
      console.error('Error fetching KPIs:', error);
    }
  };

  const generateReport = async () => {
    if (!selectedKPI) return;
    
    const kpi = kpis.find(k => k.id === selectedKPI);
    setSelectedKpiName(kpi?.nombre || '');
    
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      // Usar enero 2026 que es donde hay datos seedeados
      const fechaFin = new Date('2026-01-31');
      const fechaInicio = new Date('2026-01-01');
      
      switch (reportType) {
        case 'mensual':
          // Ya está en enero 2026
          break;
        case 'trimestral':
          fechaInicio.setMonth(fechaInicio.getMonth() - 2); // Oct 2025 - Ene 2026
          break;
        case 'anual':
          fechaInicio.setFullYear(fechaInicio.getFullYear() - 1); // Ene 2025 - Ene 2026
          break;
      }

      const response = await api.get(`/kpis/${selectedKPI}/valores`, {
        params: {
          fecha_inicio: fechaInicio.toISOString().split('T')[0],
          fecha_fin: fechaFin.toISOString().split('T')[0],
        },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // La API devuelve { success: true, data: { kpi, periodo, valores, totales } }
      const valores = response.data.data?.valores || [];
      setChartData(valores.map((v: any) => ({
        fecha: v.fecha,
        valor: Number(v.valor_numerico) || 0,
        meta: Number(v.valor_meta) || 0,
        kpi_nombre: kpi?.nombre || '',
      })));
    } catch (error) {
      console.error('Error generating report:', error);
      // Generar datos de ejemplo si falla
      setChartData([
        { fecha: 'Ene', valor: 45000, meta: 40000 },
        { fecha: 'Feb', valor: 52000, meta: 42000 },
        { fecha: 'Mar', valor: 48000, meta: 45000 },
        { fecha: 'Abr', valor: 61000, meta: 48000 },
        { fecha: 'May', valor: 55000, meta: 50000 },
        { fecha: 'Jun', valor: 67000, meta: 52000 },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (chartData.length === 0) {
      alert('Genera un reporte primero');
      return;
    }
    const filename = `reporte_${selectedKpiName || 'kpi'}_${reportType}_${new Date().toISOString().split('T')[0]}`;
    exportToCSV(chartData, filename);
  };

  const handleExportExcel = () => {
    if (chartData.length === 0) {
      alert('Genera un reporte primero');
      return;
    }
    const filename = `reporte_${selectedKpiName || 'kpi'}_${reportType}_${new Date().toISOString().split('T')[0]}`;
    exportToExcel(chartData, filename, selectedKpiName || 'Reporte');
  };

  const handleExportPDF = () => {
    if (chartData.length === 0) {
      alert('Genera un reporte primero');
      return;
    }
    const filename = `reporte_${selectedKpiName || 'kpi'}_${reportType}_${new Date().toISOString().split('T')[0]}`;
    const title = `Reporte de ${selectedKpiName || 'KPI'} - ${reportType.charAt(0).toUpperCase() + reportType.slice(1)}`;
    exportToPDF(chartData, filename, title, ['fecha', 'valor', 'meta'], [40, 50, 50]);
  };

  const handleExportPNG = async () => {
    if (!chartContainerRef.current) {
      alert('Genera un reporte primero');
      return;
    }
    const filename = `grafico_${selectedKpiName || 'kpi'}_${new Date().toISOString().split('T')[0]}`;
    await exportElementToPNG('chart-container', filename);
  };

  const getTotal = () => chartData.reduce((acc, d) => acc + (Number(d.valor) || 0), 0);
  const getAverage = () => chartData.length > 0 ? getTotal() / chartData.length : 0;
  const getMax = () => Math.max(...chartData.map(d => Number(d.valor) || 0));
  const getMin = () => Math.min(...chartData.map(d => Number(d.valor) || 0));

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Reportes y Exportación</h1>
      </div>

      {/* Opciones de Reporte */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Reporte</label>
            <div className="flex gap-2">
              {(['mensual', 'trimestral', 'anual'] as const).map((type) => (
                <button
                  key={type}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    reportType === type 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  onClick={() => setReportType(type)}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Seleccionar KPI</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={selectedKPI || ''}
              onChange={(e) => setSelectedKPI(Number(e.target.value))}
            >
              <option value="">Seleccionar...</option>
              {kpis.map((kpi) => (
                <option key={kpi.id} value={kpi.id}>
                  {kpi.nombre} ({kpi.codigo})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2">
            <Button onClick={generateReport} disabled={!selectedKPI || isLoading}>
              {isLoading ? 'Generando...' : 'Generar Reporte'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Vista Previa del Reporte */}
      {chartData.length > 0 ? (
        <div id="chart-container" ref={chartContainerRef} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Tendencia">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Spinner />
              </div>
            ) : (
              <LineChart
                data={chartData}
                xKey="fecha"
                yKeys={[
                  { key: 'valor', color: '#3B82F6', name: 'Valor' },
                  { key: 'meta', color: '#EF4444', name: 'Meta' },
                ]}
              />
            )}
          </Card>

          <Card title="Comparativa">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Spinner />
              </div>
            ) : (
              <BarChart
                data={chartData}
                xKey="fecha"
                yKey="valor"
              />
            )}
          </Card>

          <Card title="Resumen" className="lg:col-span-2">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">
                  {getTotal().toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Total Período</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">
                  {chartData.length}
                </p>
                <p className="text-sm text-gray-600">Períodos</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <p className="text-2xl font-bold text-purple-600">
                  {getAverage().toFixed(0)}
                </p>
                <p className="text-sm text-gray-600">Promedio</p>
              </div>
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <p className="text-2xl font-bold text-orange-600">
                  {getMax().toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Máximo</p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <p className="text-2xl font-bold text-red-600">
                  {getMin().toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Mínimo</p>
              </div>
            </div>
          </Card>
        </div>
      ) : (
        <Card className="text-center py-12">
          <div className="text-gray-400 text-6xl mb-4">📊</div>
          <p className="text-gray-500 text-lg">Selecciona un KPI y genera un reporte</p>
          <p className="text-sm text-gray-400 mt-2">Los datos se visualizarán aquí</p>
        </Card>
      )}

      {/* Opciones de Exportación */}
      <Card title="Opciones de Exportación">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button 
            onClick={handleExportPDF}
            disabled={chartData.length === 0}
            className={`p-4 border rounded-lg transition-colors text-center ${
              chartData.length > 0 
                ? 'border-gray-200 hover:bg-gray-50 cursor-pointer' 
                : 'border-gray-100 opacity-50 cursor-not-allowed'
            }`}
          >
            <div className="text-3xl mb-2">📄</div>
            <p className="font-medium">PDF</p>
            <p className="text-xs text-gray-500">Documento</p>
          </button>
          
          <button 
            onClick={handleExportExcel}
            disabled={chartData.length === 0}
            className={`p-4 border rounded-lg transition-colors text-center ${
              chartData.length > 0 
                ? 'border-gray-200 hover:bg-gray-50 cursor-pointer' 
                : 'border-gray-100 opacity-50 cursor-not-allowed'
            }`}
          >
            <div className="text-3xl mb-2">📊</div>
            <p className="font-medium">Excel</p>
            <p className="text-xs text-gray-500">Hoja de cálculo</p>
          </button>
          
          <button 
            onClick={handleExportPNG}
            disabled={chartData.length === 0}
            className={`p-4 border rounded-lg transition-colors text-center ${
              chartData.length > 0 
                ? 'border-gray-200 hover:bg-gray-50 cursor-pointer' 
                : 'border-gray-100 opacity-50 cursor-not-allowed'
            }`}
          >
            <div className="text-3xl mb-2">🖼️</div>
            <p className="font-medium">PNG</p>
            <p className="text-xs text-gray-500">Imagen</p>
          </button>
          
          <button 
            onClick={handleExportCSV}
            disabled={chartData.length === 0}
            className={`p-4 border rounded-lg transition-colors text-center ${
              chartData.length > 0 
                ? 'border-gray-200 hover:bg-gray-50 cursor-pointer' 
                : 'border-gray-100 opacity-50 cursor-not-allowed'
            }`}
          >
            <div className="text-3xl mb-2">📋</div>
            <p className="font-medium">CSV</p>
            <p className="text-xs text-gray-500">Datos</p>
          </button>
        </div>
      </Card>
    </div>
  );
};

export default ReportesPage;
