import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, Search, Filter, Calendar, User, 
  Phone, Edit, Trash2, CheckCircle, XCircle,
  Clock, MessageSquare, CreditCard
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Reservations = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchReservations();
  }, [filterStatus]);

  const fetchReservations = async () => {
    try {
      let url = '/api/reservations';
      if (filterStatus !== 'all') {
        url += `?status=${filterStatus}`;
      }
      const response = await axios.get(url);
      setReservations(response.data);
    } catch (error) {
      toast.error('Erro ao carregar reservas');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (id) => {
    try {
      await axios.post(`/api/reservations/${id}/checkin`);
      toast.success('Check-in realizado com sucesso');
      fetchReservations();
    } catch (error) {
      toast.error('Erro ao fazer check-in');
    }
  };

  const handleCheckOut = async (id) => {
    try {
      await axios.post(`/api/reservations/${id}/checkout`);
      toast.success('Check-out realizado com sucesso');
      fetchReservations();
    } catch (error) {
      toast.error('Erro ao fazer check-out');
    }
  };

  const handleCancel = async (id) => {
    if (window.confirm('Tem certeza que deseja cancelar esta reserva?')) {
      try {
        await axios.post(`/api/reservations/${id}/cancel`);
        toast.success('Reserva cancelada');
        fetchReservations();
      } catch (error) {
        toast.error('Erro ao cancelar reserva');
      }
    }
  };

  const sendWhatsApp = (phone, guestName) => {
    const message = `Olá ${guestName}! Esta é uma mensagem da Pousada Fácil.`;
    const formattedPhone = phone.replace(/\D/g, '');
    const whatsappNumber = formattedPhone.startsWith('55') ? formattedPhone : `55${formattedPhone}`;
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'badge-warning',
      confirmed: 'badge-info',
      checked_in: 'badge-success',
      completed: 'badge',
      cancelled: 'badge-danger'
    };
    const labels = {
      pending: 'Pendente',
      confirmed: 'Confirmada',
      checked_in: 'Hospedado',
      completed: 'Concluída',
      cancelled: 'Cancelada'
    };
    return <span className={`badge ${badges[status]}`}>{labels[status]}</span>;
  };

  const filteredReservations = reservations.filter(reservation => 
    reservation.guest_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    reservation.room_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Reservas</h1>
        <Link to="/reservations/new" className="btn-primary flex items-center space-x-2">
          <Plus className="h-5 w-5" />
          <span>Nova Reserva</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por hóspede ou quarto..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input-field"
            >
              <option value="all">Todos os Status</option>
              <option value="pending">Pendente</option>
              <option value="confirmed">Confirmada</option>
              <option value="checked_in">Hospedado</option>
              <option value="completed">Concluída</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </div>
        </div>
      </div>

      {/* Reservations Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Hóspede</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Quarto</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Check-in</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Check-out</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Valor</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredReservations.map((reservation) => (
                <tr key={reservation.id} className="border-t hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium text-gray-800">{reservation.guest_name}</p>
                      <p className="text-sm text-gray-500">{reservation.guest_phone}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium">{reservation.room_number}</p>
                      <p className="text-sm text-gray-500">{reservation.room_name}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm">
                    {format(new Date(reservation.check_in), 'dd/MM/yyyy')}
                  </td>
                  <td className="py-3 px-4 text-sm">
                    {format(new Date(reservation.check_out), 'dd/MM/yyyy')}
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium">R$ {reservation.total_amount.toFixed(2)}</p>
                      {reservation.paid_amount > 0 && (
                        <p className="text-sm text-green-600">
                          Pago: R$ {reservation.paid_amount.toFixed(2)}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {getStatusBadge(reservation.status)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      {reservation.status === 'confirmed' && (
                        <button
                          onClick={() => handleCheckIn(reservation.id)}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="Check-in"
                        >
                          <CheckCircle className="h-5 w-5" />
                        </button>
                      )}
                      {reservation.status === 'checked_in' && (
                        <button
                          onClick={() => handleCheckOut(reservation.id)}
                          className="p-1 text-orange-600 hover:bg-orange-50 rounded"
                          title="Check-out"
                        >
                          <Clock className="h-5 w-5" />
                        </button>
                      )}
                      <button
                        onClick={() => sendWhatsApp(reservation.guest_phone, reservation.guest_name)}
                        className="p-1 text-green-600 hover:bg-green-50 rounded"
                        title="WhatsApp"
                      >
                        <MessageSquare className="h-5 w-5" />
                      </button>
                      <Link
                        to={`/reservations/${reservation.id}/edit`}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                        title="Editar"
                      >
                        <Edit className="h-5 w-5" />
                      </Link>
                      {reservation.status !== 'cancelled' && reservation.status !== 'completed' && (
                        <button
                          onClick={() => handleCancel(reservation.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="Cancelar"
                        >
                          <XCircle className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredReservations.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              Nenhuma reserva encontrada
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reservations;