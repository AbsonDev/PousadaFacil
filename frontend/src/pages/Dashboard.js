import React, { useState, useEffect } from 'react';
import { 
  Hotel, Users, DollarSign, TrendingUp, 
  Calendar, Clock, ArrowUp, ArrowDown,
  Bed, UserCheck, UserX, AlertCircle
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [todayReservations, setTodayReservations] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, todayRes, revenueRes, activitiesRes] = await Promise.all([
        axios.get('/api/dashboard/stats'),
        axios.get('/api/reservations/today'),
        axios.get('/api/dashboard/revenue-chart?days=7'),
        axios.get('/api/dashboard/activities?limit=5')
      ]);

      setStats(statsRes.data);
      setTodayReservations(todayRes.data);
      setRevenueData(revenueRes.data);
      setActivities(activitiesRes.data);
    } catch (error) {
      toast.error('Erro ao carregar dados do dashboard');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Taxa de Ocupação',
      value: `${stats?.occupancy_rate || 0}%`,
      icon: Hotel,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600',
      description: `${stats?.occupied_rooms || 0} de ${stats?.total_rooms || 0} quartos`
    },
    {
      title: 'Receita Mensal',
      value: `R$ ${(stats?.monthly_revenue || 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600',
      trend: stats?.monthly_profit > 0 ? 'up' : 'down',
      trendValue: `R$ ${(stats?.monthly_profit || 0).toFixed(2)}`
    },
    {
      title: 'Check-ins Hoje',
      value: stats?.todays_checkins || 0,
      icon: UserCheck,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600',
      description: 'Chegadas previstas'
    },
    {
      title: 'Check-outs Hoje',
      value: stats?.todays_checkouts || 0,
      icon: UserX,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600',
      description: 'Saídas previstas'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-600">
          {format(new Date(), "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
                  {stat.description && (
                    <p className="text-xs text-gray-500 mt-1">{stat.description}</p>
                  )}
                  {stat.trend && (
                    <div className="flex items-center mt-2">
                      {stat.trend === 'up' ? (
                        <ArrowUp className="h-4 w-4 text-green-500 mr-1" />
                      ) : (
                        <ArrowDown className="h-4 w-4 text-red-500 mr-1" />
                      )}
                      <span className={`text-sm ${stat.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                        {stat.trendValue}
                      </span>
                    </div>
                  )}
                </div>
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`h-6 w-6 ${stat.textColor}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Receitas vs Despesas (7 dias)</h2>
          {revenueData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(date) => format(new Date(date), 'dd/MM')}
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={(date) => format(new Date(date), 'dd/MM/yyyy')}
                  formatter={(value) => `R$ ${value.toFixed(2)}`}
                />
                <Line 
                  type="monotone" 
                  dataKey="income" 
                  stroke="#10b981" 
                  name="Receitas"
                  strokeWidth={2}
                />
                <Line 
                  type="monotone" 
                  dataKey="expense" 
                  stroke="#ef4444" 
                  name="Despesas"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              Sem dados para exibir
            </div>
          )}
        </div>

        {/* Today's Activities */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Atividades do Dia</h2>
          <div className="space-y-3">
            {todayReservations.length > 0 ? (
              todayReservations.slice(0, 5).map((reservation) => (
                <div key={reservation.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className={`p-2 rounded-lg ${
                    reservation.action === 'check_in' ? 'bg-green-100' : 'bg-orange-100'
                  }`}>
                    {reservation.action === 'check_in' ? (
                      <UserCheck className="h-4 w-4 text-green-600" />
                    ) : (
                      <UserX className="h-4 w-4 text-orange-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {reservation.guest_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      Quarto {reservation.room_number} • {reservation.action === 'check_in' ? 'Check-in' : 'Check-out'}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p>Nenhuma atividade hoje</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Atividades Recentes</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Tipo</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Descrição</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Data</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((activity, index) => (
                <tr key={index} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <span className={`badge ${
                      activity.type === 'reservation' ? 'badge-info' : 'badge-success'
                    }`}>
                      {activity.type === 'reservation' ? 'Reserva' : 'Transação'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-800">{activity.description}</td>
                  <td className="py-3 px-4 text-sm text-gray-500">
                    {format(new Date(activity.date), 'dd/MM/yyyy HH:mm')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;