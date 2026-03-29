import { useState, useEffect } from 'react';
import { useKPIStore } from '@/store/kpiStore';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Spinner } from '@/components/common/Spinner';

const KPIsPage: React.FC = () => {
  const { kpis, fetchKPIs, createKPI, updateKPI, deleteKPI, isLoading } = useKPIStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKPI, setEditingKPI] = useState<any>(null);
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    descripcion: '',
    formula: '',
    unidad_medida: 'currency',
    tipo_grafico_default: 'bar',
    activo: true,
  });

  useEffect(() => {
    fetchKPIs();
  }, [fetchKPIs]);

  const filteredKPIs = kpis.filter(kpi =>
    kpi.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    kpi.codigo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingKPI) {
        await updateKPI(editingKPI.id, formData);
      } else {
        await createKPI(formData);
      }
      setIsModalOpen(false);
      setEditingKPI(null);
      resetForm();
    } catch (error) {
      console.error('Error saving KPI:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      codigo: '',
      nombre: '',
      descripcion: '',
      formula: '',
      unidad_medida: 'currency',
      tipo_grafico_default: 'bar',
      activo: true,
    });
  };

  const handleEdit = (kpi: any) => {
    setEditingKPI(kpi);
    setFormData({
      codigo: kpi.codigo,
      nombre: kpi.nombre,
      descripcion: kpi.descripcion,
      formula: kpi.formula,
      unidad_medida: kpi.unidad_medida,
      tipo_grafico_default: kpi.tipo_grafico_default,
      activo: kpi.activo,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (confirm('¿Estás seguro de eliminar este KPI?')) {
      await deleteKPI(id);
    }
  };

  const getUnidadMedidaBadge = (unidad: string) => {
    const colors: Record<string, string> = {
      currency: 'bg-green-100 text-green-800',
      percentage: 'bg-blue-100 text-blue-800',
      units: 'bg-purple-100 text-purple-800',
      score: 'bg-yellow-100 text-yellow-800',
      seconds: 'bg-gray-100 text-gray-800',
    };
    return colors[unidad] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Gestión de KPIs</h1>
        <div className="flex-1" />
        <Button onClick={() => { resetForm(); setEditingKPI(null); setIsModalOpen(true); }}>
          + Nuevo KPI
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

      {/* Lista de KPIs */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredKPIs.map((kpi) => (
            <Card key={kpi.id} className="hover:shadow-md transition-shadow">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{kpi.nombre}</h3>
                    <p className="text-sm text-gray-500">{kpi.codigo}</p>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full ${getUnidadMedidaBadge(kpi.unidad_medida)}`}>
                    {kpi.unidad_medida}
                  </span>
                </div>
                
                <p className="text-sm text-gray-600 line-clamp-2">
                  {kpi.descripcion}
                </p>

                <div className="text-xs text-gray-500">
                  <p>Fórmula: {kpi.formula}</p>
                  <p>Tipo: {kpi.tipo_grafico_default}</p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t">
                  <span className={`px-2 py-1 text-xs rounded ${kpi.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {kpi.activo ? 'Activo' : 'Inactivo'}
                  </span>
                  <div className="flex-1" />
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(kpi)}>
                    Editar
                  </Button>
                  <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDelete(kpi.id)}>
                    Eliminar
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {filteredKPIs.length === 0 && !isLoading && (
        <div className="text-center py-12 text-gray-500">
          No se encontraron KPIs
        </div>
      )}

      {/* Modal de creación/edición */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingKPI(null); }}
        title={editingKPI ? 'Editar KPI' : 'Nuevo KPI'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Código"
            value={formData.codigo}
            onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
            required
            placeholder="ej: VENTAS_NETAS"
          />
          <Input
            label="Nombre"
            value={formData.nombre}
            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
            required
            placeholder="ej: Ventas Netas"
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={formData.descripcion}
              onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
              rows={3}
            />
          </div>
          <Input
            label="Fórmula"
            value={formData.formula}
            onChange={(e) => setFormData({ ...formData, formula: e.target.value })}
            placeholder="ej: SUM(ventas) - SUM(devoluciones)"
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unidad de Medida</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={formData.unidad_medida}
              onChange={(e) => setFormData({ ...formData, unidad_medida: e.target.value })}
            >
              <option value="currency">Moneda ($)</option>
              <option value="percentage">Porcentaje (%)</option>
              <option value="units">Unidades</option>
              <option value="score">Puntaje</option>
              <option value="seconds">Segundos</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Gráfico</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={formData.tipo_grafico_default}
              onChange={(e) => setFormData({ ...formData, tipo_grafico_default: e.target.value })}
            >
              <option value="bar">Barras</option>
              <option value="line">Línea</option>
              <option value="gauge">Medidor</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="activo"
              checked={formData.activo}
              onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
              className="rounded border-gray-300"
            />
            <label htmlFor="activo" className="text-sm text-gray-700">KPI Activo</label>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">
              {editingKPI ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default KPIsPage;
