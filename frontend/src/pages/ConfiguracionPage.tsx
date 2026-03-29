import { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Spinner } from '@/components/common/Spinner';
import { api } from '@/services/api';

interface UserProfile {
  user_id: number;
  username: string;
  email: string;
  rol: string;
  ultimo_login: string;
  activo: boolean;
}

const ConfiguracionPage: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(response.data.data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwords.new !== passwords.confirm) {
      setMessage({ type: 'error', text: 'Las contraseñas no coinciden' });
      return;
    }

    if (passwords.new.length < 8) {
      setMessage({ type: 'error', text: 'La contraseña debe tener al menos 8 caracteres' });
      return;
    }

    setIsSaving(true);
    setMessage(null);
    
    try {
      const token = localStorage.getItem('token');
      await api.post('/auth/change-password', {
        current_password: passwords.current,
        new_password: passwords.new,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setMessage({ type: 'success', text: 'Contraseña actualizada correctamente' });
      setPasswords({ current: '', new: '', confirm: '' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Error al cambiar la contraseña' });
    } finally {
      setIsSaving(false);
    }
  };

  const getRolBadge = (rol: string) => {
    const colors: Record<string, string> = {
      admin: 'bg-red-100 text-red-800',
      editor: 'bg-blue-100 text-blue-800',
      viewer: 'bg-gray-100 text-gray-800',
    };
    return colors[rol] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'Nunca';
    return new Date(dateStr).toLocaleString('es-AR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Configuración</h1>
      </div>

      {/* Perfil del Usuario */}
      <Card title="Perfil de Usuario">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-500">Usuario</label>
              <p className="text-lg font-medium text-gray-900">{profile?.username}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Email</label>
              <p className="text-gray-900">{profile?.email}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Último Login</label>
              <p className="text-gray-900">{formatDate(profile?.ultimo_login || '')}</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-500">Rol</label>
              <span className={`inline-block px-3 py-1 text-sm rounded-full mt-1 ${getRolBadge(profile?.rol || '')}`}>
                {profile?.rol || 'viewer'}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Estado</label>
              <span className={`inline-block px-3 py-1 text-sm rounded-full mt-1 ${profile?.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {profile?.activo ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            <div className="pt-4">
              <Button variant="secondary">Editar Perfil</Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Cambiar Contraseña */}
      <Card title="Cambiar Contraseña">
        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
          {message && (
            <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {message.text}
            </div>
          )}
          
          <Input
            label="Contraseña Actual"
            type="password"
            value={passwords.current}
            onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
            required
          />
          <Input
            label="Nueva Contraseña"
            type="password"
            value={passwords.new}
            onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
            required
            hint="Mínimo 8 caracteres"
          />
          <Input
            label="Confirmar Nueva Contraseña"
            type="password"
            value={passwords.confirm}
            onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
            required
          />
          
          <Button type="submit" disabled={isSaving}>
            {isSaving ? 'Guardando...' : 'Cambiar Contraseña'}
          </Button>
        </form>
      </Card>

      {/* Configuración de la Plataforma */}
      <Card title="Configuración de la Plataforma">
        <div className="space-y-6">
          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div>
              <p className="font-medium text-gray-900">Tema de la Interfaz</p>
              <p className="text-sm text-gray-500">Apariencia general de la aplicación</p>
            </div>
            <select className="px-3 py-2 border border-gray-300 rounded-lg">
              <option>Claro</option>
              <option>Oscuro</option>
              <option>Automático</option>
            </select>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div>
              <p className="font-medium text-gray-900">Notificaciones</p>
              <p className="text-sm text-gray-500">Recibir alertas por email</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div>
              <p className="font-medium text-gray-900">Actualizaciones Automáticas</p>
              <p className="text-sm text-gray-500">Mantener la app actualizada</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium text-gray-900">Modo Debug</p>
              <p className="text-sm text-gray-500">Mostrar información de desarrollo</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>
      </Card>

      {/* Información del Sistema */}
      <Card title="Información del Sistema">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">Versión</p>
            <p className="font-mono text-lg font-semibold">1.0.0</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">API</p>
            <p className="font-mono text-lg font-semibold">v1</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">Entorno</p>
            <p className="font-mono text-lg font-semibold">development</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">DB</p>
            <p className="font-mono text-lg font-semibold">PostgreSQL 15</p>
          </div>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card title="Zona de Peligro" className="border-red-200 bg-red-50">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-red-900">Eliminar Cuenta</p>
              <p className="text-sm text-red-700">Esta acción es irreversible</p>
            </div>
            <Button variant="danger">Eliminar Cuenta</Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ConfiguracionPage;
