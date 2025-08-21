import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Calendar, User, Bed, DollarSign, 
  MessageSquare, CreditCard, Save, X,
  QrCode, Phone
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { format, differenceInDays } from 'date-fns';

const ReservationForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;
  
  const [loading, setLoading] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [guests, setGuests] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showNewGuestForm, setShowNewGuestForm] = useState(false);
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixData, setPixData] = useState(null);
  
  const [formData, setFormData] = useState({
    room_id: '',
    guest_id: '',
    check_in: '',
    check_out: '',
    adults: 1,
    children: 0,
    total_amount: 0,
    paid_amount: 0,
    payment_method: '',
    notes: ''
  });

  const [guestForm, setGuestForm] = useState({
    name: '',
    phone: '',
    email: '',
    document: ''
  });

  useEffect(() => {
    fetchData();
    if (isEditing) {
      fetchReservation();
    }
  }, [id]);

  useEffect(() => {
    calculateTotal();
  }, [formData.check_in, formData.check_out, selectedRoom]);

  const fetchData = async () => {
    try {
      const [roomsRes, guestsRes] = await Promise.all([
        axios.get('/api/rooms'),
        axios.get('/api/guests')
      ]);
      setRooms(roomsRes.data);
      setGuests(guestsRes.data);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    }
  };

  const fetchReservation = async () => {
    try {
      const response = await axios.get(`/api/reservations/${id}`);
      const reservation = response.data;
      setFormData({
        room_id: reservation.room_id,
        guest_id: reservation.guest_id,
        check_in: reservation.check_in.split('T')[0],
        check_out: reservation.check_out.split('T')[0],
        adults: reservation.adults,
        children: reservation.children,
        total_amount: reservation.total_amount,
        paid_amount: reservation.paid_amount,
        payment_method: reservation.payment_method || '',
        notes: reservation.notes || ''
      });
      const room = rooms.find(r => r.id === reservation.room_id);
      setSelectedRoom(room);
    } catch (error) {
      toast.error('Erro ao carregar reserva');
    }
  };

  const calculateTotal = () => {
    if (formData.check_in && formData.check_out && selectedRoom) {
      const days = differenceInDays(new Date(formData.check_out), new Date(formData.check_in));
      if (days > 0) {
        const total = days * selectedRoom.price_per_night;
        setFormData(prev => ({ ...prev, total_amount: total }));
      }
    }
  };

  const handleRoomSelect = (roomId) => {
    const room = rooms.find(r => r.id === parseInt(roomId));
    setSelectedRoom(room);
    setFormData({ ...formData, room_id: roomId });
  };

  const handleCreateGuest = async () => {
    try {
      const response = await axios.post('/api/guests', guestForm);
      toast.success('Hóspede cadastrado com sucesso');
      setFormData({ ...formData, guest_id: response.data.id });
      setShowNewGuestForm(false);
      setGuestForm({ name: '', phone: '', email: '', document: '' });
      fetchData(); // Refresh guests list
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao cadastrar hóspede');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isEditing) {
        await axios.put(`/api/reservations/${id}`, formData);
        toast.success('Reserva atualizada com sucesso');
      } else {
        const response = await axios.post('/api/reservations', formData);
        toast.success('Reserva criada com sucesso');
        
        // Send WhatsApp confirmation
        const guest = guests.find(g => g.id === parseInt(formData.guest_id));
        if (guest && guest.phone) {
          sendWhatsAppConfirmation(guest, response.data.id);
        }
      }
      navigate('/reservations');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao salvar reserva');
    } finally {
      setLoading(false);
    }
  };

  const sendWhatsAppConfirmation = (guest, reservationId) => {
    const message = `Olá ${guest.name}! 🏨\n\nSua reserva foi confirmada!\n\n📅 Check-in: ${format(new Date(formData.check_in), 'dd/MM/yyyy')}\n📅 Check-out: ${format(new Date(formData.check_out), 'dd/MM/yyyy')}\n🛏️ Quarto: ${selectedRoom.name}\n💰 Valor Total: R$ ${formData.total_amount.toFixed(2)}\n\nQualquer dúvida, estamos à disposição!\n\nAtenciosamente,\nPousada Fácil`;
    
    axios.post('/api/whatsapp/send', {
      phone: guest.phone,
      message,
      guest_id: guest.id,
      reservation_id: reservationId,
      type: 'confirmation'
    });
  };

  const generatePix = async () => {
    try {
      const response = await axios.post('/api/pix/generate', {
        amount: formData.total_amount - formData.paid_amount,
        reservation_id: id,
        description: `Reserva Quarto ${selectedRoom?.number}`
      });
      setPixData(response.data);
      setShowPixModal(true);
    } catch (error) {
      toast.error('Erro ao gerar código PIX');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">
          {isEditing ? 'Editar Reserva' : 'Nova Reserva'}
        </h1>
        <button
          onClick={() => navigate('/reservations')}
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          <X className="h-6 w-6 text-gray-600" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Guest Selection */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <User className="h-5 w-5 mr-2 text-primary-600" />
            Hóspede
          </h2>
          
          {!showNewGuestForm ? (
            <div className="space-y-4">
              <select
                value={formData.guest_id}
                onChange={(e) => setFormData({...formData, guest_id: e.target.value})}
                className="input-field"
                required
              >
                <option value="">Selecione um hóspede</option>
                {guests.map(guest => (
                  <option key={guest.id} value={guest.id}>
                    {guest.name} - {guest.phone}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewGuestForm(true)}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                + Cadastrar novo hóspede
              </button>
            </div>
          ) : (
            <div className="space-y-4 border-l-4 border-primary-500 pl-4">
              <h3 className="font-medium">Novo Hóspede</h3>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Nome completo"
                  value={guestForm.name}
                  onChange={(e) => setGuestForm({...guestForm, name: e.target.value})}
                  className="input-field"
                  required
                />
                <input
                  type="tel"
                  placeholder="Telefone"
                  value={guestForm.phone}
                  onChange={(e) => setGuestForm({...guestForm, phone: e.target.value})}
                  className="input-field"
                  required
                />
                <input
                  type="email"
                  placeholder="Email (opcional)"
                  value={guestForm.email}
                  onChange={(e) => setGuestForm({...guestForm, email: e.target.value})}
                  className="input-field"
                />
                <input
                  type="text"
                  placeholder="CPF (opcional)"
                  value={guestForm.document}
                  onChange={(e) => setGuestForm({...guestForm, document: e.target.value})}
                  className="input-field"
                />
              </div>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={handleCreateGuest}
                  className="btn-primary"
                >
                  Cadastrar Hóspede
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewGuestForm(false)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Room Selection */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Bed className="h-5 w-5 mr-2 text-primary-600" />
            Quarto
          </h2>
          <select
            value={formData.room_id}
            onChange={(e) => handleRoomSelect(e.target.value)}
            className="input-field mb-4"
            required
          >
            <option value="">Selecione um quarto</option>
            {rooms.filter(room => room.status === 'available').map(room => (
              <option key={room.id} value={room.id}>
                {room.number} - {room.name} (R$ {room.price_per_night}/noite)
              </option>
            ))}
          </select>
          
          {selectedRoom && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="font-medium">{selectedRoom.name}</p>
              <p className="text-sm text-gray-600">Capacidade: {selectedRoom.capacity} pessoas</p>
              <p className="text-sm text-gray-600">Diária: R$ {selectedRoom.price_per_night}</p>
            </div>
          )}
        </div>

        {/* Dates and Guests */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Calendar className="h-5 w-5 mr-2 text-primary-600" />
            Datas e Hóspedes
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Check-in
              </label>
              <input
                type="date"
                value={formData.check_in}
                onChange={(e) => setFormData({...formData, check_in: e.target.value})}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Check-out
              </label>
              <input
                type="date"
                value={formData.check_out}
                onChange={(e) => setFormData({...formData, check_out: e.target.value})}
                min={formData.check_in}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Adultos
              </label>
              <input
                type="number"
                min="1"
                value={formData.adults}
                onChange={(e) => setFormData({...formData, adults: parseInt(e.target.value)})}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Crianças
              </label>
              <input
                type="number"
                min="0"
                value={formData.children}
                onChange={(e) => setFormData({...formData, children: parseInt(e.target.value)})}
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Payment */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <DollarSign className="h-5 w-5 mr-2 text-primary-600" />
            Pagamento
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Valor Total
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.total_amount}
                onChange={(e) => setFormData({...formData, total_amount: parseFloat(e.target.value)})}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Valor Pago
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.paid_amount}
                onChange={(e) => setFormData({...formData, paid_amount: parseFloat(e.target.value)})}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Forma de Pagamento
              </label>
              <select
                value={formData.payment_method}
                onChange={(e) => setFormData({...formData, payment_method: e.target.value})}
                className="input-field"
              >
                <option value="">Selecione...</option>
                <option value="cash">Dinheiro</option>
                <option value="pix">PIX</option>
                <option value="credit_card">Cartão de Crédito</option>
                <option value="debit_card">Cartão de Débito</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={generatePix}
                className="btn-secondary flex items-center space-x-2"
              >
                <QrCode className="h-4 w-4" />
                <span>Gerar PIX</span>
              </button>
            </div>
          </div>
          
          {formData.total_amount > 0 && (
            <div className="mt-4 p-4 bg-primary-50 rounded-lg">
              <p className="text-sm text-gray-600">Saldo a pagar:</p>
              <p className="text-2xl font-bold text-primary-600">
                R$ {(formData.total_amount - formData.paid_amount).toFixed(2)}
              </p>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <MessageSquare className="h-5 w-5 mr-2 text-primary-600" />
            Observações
          </h2>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({...formData, notes: e.target.value})}
            className="input-field"
            rows="4"
            placeholder="Observações sobre a reserva..."
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => navigate('/reservations')}
            className="btn-secondary"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex items-center space-x-2"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <Save className="h-5 w-5" />
                <span>{isEditing ? 'Atualizar' : 'Criar'} Reserva</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* PIX Modal */}
      {showPixModal && pixData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Pagamento via PIX</h3>
            <div className="space-y-4">
              <div className="text-center">
                <img src={pixData.qr_code} alt="QR Code PIX" className="mx-auto" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Chave PIX:</p>
                <p className="font-mono bg-gray-100 p-2 rounded">{pixData.pix_key}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Valor:</p>
                <p className="text-2xl font-bold text-green-600">R$ {pixData.amount.toFixed(2)}</p>
              </div>
              <button
                onClick={() => setShowPixModal(false)}
                className="w-full btn-primary"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReservationForm;