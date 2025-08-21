import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, User, Bell, CreditCard, 
  MessageSquare, Shield, Save, Hotel, Mail, Phone,
  MapPin, Globe, Clock, DollarSign
} from 'lucide-react';
import toast from 'react-hot-toast';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({
    hotelName: 'Pousada Fácil',
    email: 'contato@pousadafacil.com',
    phone: '(81) 99999-9999',
    address: 'Rua das Flores, 123',
    city: 'Recife',
    state: 'PE',
    checkInTime: '14:00',
    checkOutTime: '12:00',
    pixKey: 'pousadafacil@email.com',
    whatsappNumber: '5581999999999',
    enableNotifications: true,
    enableWhatsApp: true,
    enablePix: true,
    currency: 'BRL'
  });

  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });

  const tabs = [
    { id: 'general', name: 'Geral', icon: Hotel },
    { id: 'payment', name: 'Pagamento', icon: CreditCard },
    { id: 'notifications', name: 'Notificações', icon: Bell },
    { id: 'security', name: 'Segurança', icon: Shield }
  ];

  const handleSaveSettings = () => {
    // In a real app, this would save to the backend
    localStorage.setItem('pousadaSettings', JSON.stringify(settings));
    toast.success('Configurações salvas com sucesso!');
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) {
      toast.error('As senhas não coincidem');
      return;
    }
    if (passwords.new.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }
    // In a real app, this would call the API
    toast.success('Senha alterada com sucesso!');
    setPasswords({ current: '', new: '', confirm: '' });
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'general':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">Informações da Pousada</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome da Pousada
                  </label>
                  <input
                    type="text"
                    value={settings.hotelName}
                    onChange={(e) => setSettings({...settings, hotelName: e.target.value})}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) => setSettings({...settings, email: e.target.value})}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Telefone
                  </label>
                  <input
                    type="tel"
                    value={settings.phone}
                    onChange={(e) => setSettings({...settings, phone: e.target.value})}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Endereço
                  </label>
                  <input
                    type="text"
                    value={settings.address}
                    onChange={(e) => setSettings({...settings, address: e.target.value})}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={settings.city}
                    onChange={(e) => setSettings({...settings, city: e.target.value})}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Estado
                  </label>
                  <input
                    type="text"
                    value={settings.state}
                    onChange={(e) => setSettings({...settings, state: e.target.value})}
                    className="input-field"
                    maxLength="2"
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Horários</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Horário de Check-in
                  </label>
                  <input
                    type="time"
                    value={settings.checkInTime}
                    onChange={(e) => setSettings({...settings, checkInTime: e.target.value})}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Horário de Check-out
                  </label>
                  <input
                    type="time"
                    value={settings.checkOutTime}
                    onChange={(e) => setSettings({...settings, checkOutTime: e.target.value})}
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 'payment':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">Configurações de PIX</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Chave PIX
                  </label>
                  <input
                    type="text"
                    value={settings.pixKey}
                    onChange={(e) => setSettings({...settings, pixKey: e.target.value})}
                    className="input-field"
                    placeholder="email@exemplo.com ou CPF/CNPJ"
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="enablePix"
                    checked={settings.enablePix}
                    onChange={(e) => setSettings({...settings, enablePix: e.target.checked})}
                    className="mr-2"
                  />
                  <label htmlFor="enablePix" className="text-sm text-gray-700">
                    Habilitar pagamentos via PIX
                  </label>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Moeda</h3>
              <select
                value={settings.currency}
                onChange={(e) => setSettings({...settings, currency: e.target.value})}
                className="input-field w-full md:w-auto"
              >
                <option value="BRL">Real Brasileiro (R$)</option>
                <option value="USD">Dólar Americano ($)</option>
                <option value="EUR">Euro (€)</option>
              </select>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">WhatsApp</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Número do WhatsApp Business
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappNumber}
                    onChange={(e) => setSettings({...settings, whatsappNumber: e.target.value})}
                    className="input-field"
                    placeholder="5581999999999"
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="enableWhatsApp"
                    checked={settings.enableWhatsApp}
                    onChange={(e) => setSettings({...settings, enableWhatsApp: e.target.checked})}
                    className="mr-2"
                  />
                  <label htmlFor="enableWhatsApp" className="text-sm text-gray-700">
                    Habilitar notificações via WhatsApp
                  </label>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Notificações do Sistema</h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="enableNotifications"
                    checked={settings.enableNotifications}
                    onChange={(e) => setSettings({...settings, enableNotifications: e.target.checked})}
                    className="mr-2"
                  />
                  <label htmlFor="enableNotifications" className="text-sm text-gray-700">
                    Receber notificações de novas reservas
                  </label>
                </div>
              </div>
            </div>
          </div>
        );

      case 'security':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">Alterar Senha</h3>
              <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Senha Atual
                  </label>
                  <input
                    type="password"
                    value={passwords.current}
                    onChange={(e) => setPasswords({...passwords, current: e.target.value})}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nova Senha
                  </label>
                  <input
                    type="password"
                    value={passwords.new}
                    onChange={(e) => setPasswords({...passwords, new: e.target.value})}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Confirmar Nova Senha
                  </label>
                  <input
                    type="password"
                    value={passwords.confirm}
                    onChange={(e) => setPasswords({...passwords, confirm: e.target.value})}
                    className="input-field"
                    required
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Alterar Senha
                </button>
              </form>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Sessão</h3>
              <p className="text-sm text-gray-600 mb-4">
                Sua sessão expira automaticamente após 7 dias de inatividade.
              </p>
              <button className="btn-secondary">
                Encerrar Todas as Sessões
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Configurações</h1>
        <button
          onClick={handleSaveSettings}
          className="btn-primary flex items-center space-x-2"
        >
          <Save className="h-5 w-5" />
          <span>Salvar Alterações</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="card p-0 overflow-hidden">
        <div className="flex border-b">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-4 transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-50 text-primary-600 border-b-2 border-primary-600'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="font-medium">{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {renderTabContent()}
        </div>
      </div>

      {/* System Info */}
      <div className="card bg-gray-50">
        <h3 className="text-sm font-semibold text-gray-700 mb-2">Informações do Sistema</h3>
        <div className="text-xs text-gray-600 space-y-1">
          <p>Versão: 1.0.0 MVP</p>
          <p>Última atualização: {new Date().toLocaleDateString('pt-BR')}</p>
          <p>Suporte: suporte@pousadafacil.com</p>
        </div>
      </div>
    </div>
  );
};

export default Settings;