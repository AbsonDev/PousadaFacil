import React, { useState, useEffect } from 'react';
import { 
  Plus, Edit, Trash2, Bed, Users, 
  DollarSign, Wifi, Car, Coffee, Tv,
  Wind, Search
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

const Rooms = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    number: '',
    name: '',
    type: 'standard',
    capacity: 2,
    price_per_night: '',
    amenities: 'Ar condicionado, Wi-Fi, TV, Frigobar'
  });

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const response = await axios.get('/api/rooms');
      setRooms(response.data);
    } catch (error) {
      toast.error('Erro ao carregar quartos');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingRoom) {
        await axios.put(`/api/rooms/${editingRoom.id}`, formData);
        toast.success('Quarto atualizado com sucesso');
      } else {
        await axios.post('/api/rooms', formData);
        toast.success('Quarto criado com sucesso');
      }
      setShowModal(false);
      resetForm();
      fetchRooms();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao salvar quarto');
    }
  };

  const handleEdit = (room) => {
    setEditingRoom(room);
    setFormData({
      number: room.number,
      name: room.name,
      type: room.type,
      capacity: room.capacity,
      price_per_night: room.price_per_night,
      amenities: room.amenities
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir este quarto?')) {
      try {
        await axios.delete(`/api/rooms/${id}`);
        toast.success('Quarto excluído com sucesso');
        fetchRooms();
      } catch (error) {
        toast.error(error.response?.data?.error || 'Erro ao excluir quarto');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      number: '',
      name: '',
      type: 'standard',
      capacity: 2,
      price_per_night: '',
      amenities: 'Ar condicionado, Wi-Fi, TV, Frigobar'
    });
    setEditingRoom(null);
  };

  const getStatusColor = (status) => {
    return status === 'available' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
  };

  const getTypeLabel = (type) => {
    const labels = {
      standard: 'Standard',
      superior: 'Superior',
      suite: 'Suíte',
      family: 'Família'
    };
    return labels[type] || type;
  };

  const filteredRooms = rooms.filter(room => 
    room.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    room.number.toLowerCase().includes(searchTerm.toLowerCase())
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
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Quartos</h1>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Novo Quarto</span>
        </button>
      </div>

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar quarto..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRooms.map((room) => (
          <div key={room.id} className="card hover:shadow-lg transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
                  Quarto {room.number}
                </h3>
                <p className="text-sm text-gray-600">{room.name}</p>
              </div>
              <span className={`badge ${getStatusColor(room.status)}`}>
                {room.status === 'available' ? 'Disponível' : 'Ocupado'}
              </span>
            </div>

            <div className="space-y-3 mb-4">
              <div className="flex items-center text-gray-600">
                <Bed className="h-4 w-4 mr-2" />
                <span className="text-sm">{getTypeLabel(room.type)}</span>
              </div>
              <div className="flex items-center text-gray-600">
                <Users className="h-4 w-4 mr-2" />
                <span className="text-sm">Capacidade: {room.capacity} pessoas</span>
              </div>
              <div className="flex items-center text-gray-800 font-semibold">
                <DollarSign className="h-4 w-4 mr-2" />
                <span>R$ {room.price_per_night.toFixed(2)}/noite</span>
              </div>
            </div>

            {room.amenities && (
              <div className="mb-4">
                <p className="text-xs text-gray-500 mb-2">Comodidades:</p>
                <p className="text-sm text-gray-600">{room.amenities}</p>
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-4 border-t">
              <button
                onClick={() => handleEdit(room)}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
              >
                <Edit className="h-4 w-4" />
              </button>
              <button
                onClick={() => handleDelete(room.id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-semibold mb-4">
              {editingRoom ? 'Editar Quarto' : 'Novo Quarto'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Número do Quarto
                </label>
                <input
                  type="text"
                  value={formData.number}
                  onChange={(e) => setFormData({...formData, number: e.target.value})}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                  className="input-field"
                  required
                >
                  <option value="standard">Standard</option>
                  <option value="superior">Superior</option>
                  <option value="suite">Suíte</option>
                  <option value="family">Família</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Capacidade
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.capacity}
                  onChange={(e) => setFormData({...formData, capacity: parseInt(e.target.value)})}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Preço por Noite
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price_per_night}
                  onChange={(e) => setFormData({...formData, price_per_night: e.target.value})}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Comodidades
                </label>
                <textarea
                  value={formData.amenities}
                  onChange={(e) => setFormData({...formData, amenities: e.target.value})}
                  className="input-field"
                  rows="3"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  {editingRoom ? 'Atualizar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Rooms;