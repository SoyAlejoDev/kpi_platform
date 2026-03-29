import { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Spinner } from '@/components/common/Spinner';
import { api } from '@/services/api';

interface ETLLog {
  batch_id: string;
  pipeline_nombre: string;
  fuente_tipo: string;
  fuente_detalle: string;
  inicio: string;
  fin: string | null;
  duracion_seg: number | null;
  registros_leidos: number;
  registros_insertados: number;
  registros_actualizados: number;
  registros_error: number;
  estado: string;
  mensaje_error: string | null;
  created_by: string;
}

const ETLPage: React.FC = () => {
  const [logs, setLogs] = useState<ETLLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/etl/ejecuciones', {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Mapear campos de la API a los campos esperados por el componente
      const items = response.data.data?.items || [];
      const mappedLogs: ETLLog[] = items.map((item: any) => ({
        batch_id: String(item.id),
        pipeline_nombre: item.nombre_proceso,
        fuente_tipo: item.fuente_datos,
        fuente_detalle: item.fuente_datos,
        inicio: item.fecha_inicio,
        fin: item.fecha_fin,
        duracion_seg: item.fecha_inicio && item.fecha_fin 
          ? (new Date(item.fecha_fin).getTime() - new Date(item.fecha_inicio).getTime()) / 1000 
          : null,
        registros_leidos: item.registros_leidos || 0,
        registros_insertados: item.registros_insertados || 0,
        registros_actualizados: item.registros_actualizados || 0,
        registros_error: item.errores ? 1 : 0,
        estado: item.estado,
        mensaje_error: item.errores,
        created_by: 'system'
      }));
      setLogs(mappedLogs);
    } catch (error) {
      console.error('Error fetching ETL logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const runPipeline = async () => {
    setIsRunning(true);
    try {
      const token = localStorage.getItem('token');
      await api.post('/etl/ejecutar', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchLogs();
    } catch (error) {
      console.error('Error running ETL:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const getEstadoBadge = (estado: string) => {
    const colors: Record<string, string> = {
      success: 'bg-green-100 text-green-800',
      running: 'bg-blue-100 text-blue-800',
      error: 'bg-red-100 text-red-800',
      partial: 'bg-yellow-100 text-yellow-800',
    };
    return colors[estado] || 'bg-gray-100 text-gray-800';
  };

  const getFuenteIcon = (tipo: string) => {
    const icons: Record<string, string> = {
      csv: '📄',
      api: '🌐',
      db: '🗄️',
    };
    return icons[tipo] || '📁';
  };

  const formatDuration = (segundos: number | null) => {
    if (!segundos) return '-';
    if (segundos < 60) return `${segundos.toFixed(1)}s`;
    if (segundos < 3600) return `${Math.floor(segundos / 60)}m ${(segundos % 60).toFixed(0)}s`;
    return `${Math.floor(segundos / 3600)}h ${Math.floor((segundos % 3600) / 60)}m`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Stats
  const totalRuns = logs.length;
  const successRuns = logs.filter(l => l.estado === 'success').length;
  const errorRuns = logs.filter(l => l.estado === 'error').length;
  const totalRegistros = logs.reduce((acc, l) => acc + l.registros_insertados, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">ETL - Pipeline de Datos</h1>
        <div className="flex-1" />
        <Button 
          onClick={runPipeline} 
          disabled={isRunning}
        >
          {isRunning ? 'Ejecutando...' : '▶ Ejecutar Pipeline'}
        </Button>
        <Button variant="secondary" onClick={fetchLogs}>
          Actualizar
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="text-center">
          <p className="text-3xl font-bold text-blue-600">{totalRuns}</p>
          <p className="text-sm text-gray-500">Total Ejecuciones</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-green-600">{successRuns}</p>
          <p className="text-sm text-gray-500">Exitosas</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-red-600">{errorRuns}</p>
          <p className="text-sm text-gray-500">Errores</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-purple-600">{totalRegistros.toLocaleString()}</p>
          <p className="text-sm text-gray-500">Registros Cargados</p>
        </Card>
      </div>

      {/* Lista de Logs */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Estado</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Pipeline</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Fuente</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Inicio</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Duración</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Leídos</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Insertados</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Actualizados</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Errores</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 20).map((log) => (
                  <tr key={log.batch_id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${getEstadoBadge(log.estado)}`}>
                        {log.estado}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium">{log.pipeline_nombre}</td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-2">
                        <span>{getFuenteIcon(log.fuente_tipo)}</span>
                        <span className="text-sm text-gray-500">{log.fuente_tipo}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-500">
                      {formatDate(log.inicio)}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {formatDuration(log.duracion_seg)}
                    </td>
                    <td className="py-3 px-4 text-right text-sm">{log.registros_leidos.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right text-sm text-green-600">{log.registros_insertados.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right text-sm text-blue-600">{log.registros_actualizados.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right text-sm text-red-600">{log.registros_error.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {logs.length === 0 && !isLoading && (
        <Card className="text-center py-12">
          <p className="text-gray-500">No hay ejecuciones ETL registradas</p>
          <p className="text-sm text-gray-400 mt-2">Ejecuta un pipeline para comenzar</p>
        </Card>
      )}

      {/* Información */}
      <Card className="bg-blue-50 border-blue-200">
        <h3 className="font-semibold text-blue-900 mb-2">ℹ️ Acerca del ETL</h3>
        <p className="text-sm text-blue-800">
          El pipeline ETL extrae datos de fuentes externas (CSV, APIs, bases de datos),
          los valida, transforma y carga en el data mart. Cada ejecución genera un log
          con métricas de trazabilidad.
        </p>
      </Card>
    </div>
  );
};

export default ETLPage;
