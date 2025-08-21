import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home, Calendar, Users, Bed, DollarSign, 
  Settings, LogOut, Menu, X, Hotel, UserPlus,
  MessageSquare, QrCode
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { path: '/dashboard', name: 'Dashboard', icon: Home },
    { path: '/calendar', name: 'Calendário', icon: Calendar },
    { path: '/reservations', name: 'Reservas', icon: Hotel },
    { path: '/rooms', name: 'Quartos', icon: Bed },
    { path: '/guests', name: 'Hóspedes', icon: Users },
    { path: '/cash-control', name: 'Controle de Caixa', icon: DollarSign },
    { path: '/settings', name: 'Configurações', icon: Settings },
  ];

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 z-50 h-full w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center space-x-3">
              <Hotel className="h-8 w-8 text-primary-600" />
              <span className="text-xl font-bold text-gray-800">Pousada Fácil</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden"
            >
              <X className="h-6 w-6 text-gray-500" />
            </button>
          </div>

          {/* User info */}
          <div className="px-6 py-4 border-b">
            <p className="text-sm text-gray-500">Bem-vindo,</p>
            <p className="font-semibold text-gray-800">{user?.name || 'Usuário'}</p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`
                    flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors duration-200
                    ${isActive(item.path) 
                      ? 'bg-primary-50 text-primary-600 font-medium' 
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
                    }
                  `}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Quick Actions */}
          <div className="px-4 py-4 border-t">
            <Link
              to="/reservations/new"
              className="flex items-center justify-center space-x-2 w-full btn-primary mb-3"
              onClick={() => setSidebarOpen(false)}
            >
              <UserPlus className="h-4 w-4" />
              <span>Nova Reserva</span>
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <button className="flex items-center justify-center p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                <MessageSquare className="h-5 w-5" />
              </button>
              <button className="flex items-center justify-center p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                <QrCode className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Logout */}
          <div className="p-4 border-t">
            <button
              onClick={handleLogout}
              className="flex items-center space-x-3 px-4 py-3 w-full text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
            >
              <LogOut className="h-5 w-5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:ml-64">
        {/* Mobile header */}
        <header className="lg:hidden bg-white shadow-sm">
          <div className="flex items-center justify-between p-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg hover:bg-gray-100"
            >
              <Menu className="h-6 w-6 text-gray-600" />
            </button>
            <div className="flex items-center space-x-2">
              <Hotel className="h-6 w-6 text-primary-600" />
              <span className="font-bold text-gray-800">Pousada Fácil</span>
            </div>
            <div className="w-10" /> {/* Spacer for centering */}
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;