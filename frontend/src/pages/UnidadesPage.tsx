import { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Spinner } from '@/components/common/Spinner';
import { api } from '@/services/api';

interface Unidad {
  unidad_id: number;
  codigo: string;
  nombre: string;
  tipo: string;
  padre_id: number | null;
  activo: boolean;
  created_at: string;
}

const UnidadesPage: React.FC = () => {
  const [unidades, setUnidades] = useState<Unidad[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchUnidades();
  }, []);

  const fetchUnidades = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/unidades', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUnidades(response.data.data?.items || []);
    } catch (error) {
      console.error('Error fetching unidades:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUnidades = unidades.filter(unidad =>
    unidad.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    unidad.codigo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getTipoBadge = (tipo: string) => {
    const colors: Record<string, string> = {
      region: 'bg-blue-100 text-blue-800',
      sucursal: 'bg-green-100 text-green-800',
      departamento: 'bg-purple-100 text-purple-800',
      area: 'bg-yellow-100 text-yellow-800',
      equipo: 'bg-red-100 text-red-800',
    };
    return colors[tipo?.toLowerCase()] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Unidades Organizacionales</h1>
        <div className="flex-1" />
        <Button onClick={fetchUnidades}>
          Actualizar
        </Button>
      </div>

      {/* Filtro de búsqueda */}
      <Card>
        <Input
          placeholder="Buscar por código o nombre..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="text-center">
          <p className="text-3xl font-bold text-blue-600">{unidades.length}</p>
          <p className="text-sm text-gray-500">Total Unidades</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-green-600">
            {unidades.filter(u => u.activo).length}
          </p>
          <p className="text-sm text-gray-500">Activas</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-purple-600">
            {new Set(unidades.map(u => u.tipo)).size}
          </p>
          <p className="text-sm text-gray-500">Tipos</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-orange-600">
            {unidades.filter(u => !u.padre_id).length}
          </p>
          <p className="text-sm text-gray-500">Raíces</p>
        </Card>
      </div>

      {/* Lista de Unidades */}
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
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Código</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Nombre</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Tipo</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Padre</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Estado</th>
                </tr>
              </thead>
              <tbody>
                {filteredUnidades.map((unidad) => (
                  <tr key={unidad.unidad_id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono text-sm">{unidad.codigo}</td>
                    <td className="py-3 px-4 font-medium">{unidad.nombre}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${getTipoBadge(unidad.tipo)}`}>
                        {unidad.tipo || 'N/A'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500">
                      {unidad.padre_id ? `#${unidad.padre_id}` : '-'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs rounded ${unidad.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {unidad.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {filteredUnidades.length === 0 && !isLoading && (
        <div className="text-center py-12 text-gray-500">
          No se encontraron unidades
        </div>
      )}
    </div>
  );
};

export default UnidadesPage;
