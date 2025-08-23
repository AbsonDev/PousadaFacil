const mongoose = require('mongoose');

const guestSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nome do hóspede é obrigatório'],
    trim: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Email inválido']
  },
  phone: {
    type: String,
    required: [true, 'Telefone é obrigatório']
  },
  whatsapp: {
    type: String
  },
  document: {
    type: {
      type: String,
      enum: ['cpf', 'rg', 'passport'],
      default: 'cpf'
    },
    number: {
      type: String,
      required: [true, 'Documento é obrigatório']
    }
  },
  birthDate: Date,
  address: {
    street: String,
    number: String,
    complement: String,
    neighborhood: String,
    city: String,
    state: String,
    country: {
      type: String,
      default: 'Brasil'
    },
    zipCode: String
  },
  preferences: {
    roomType: String,
    floor: String,
    specialNeeds: String,
    allergies: String,
    observations: String
  },
  isVip: {
    type: Boolean,
    default: false
  },
  totalStays: {
    type: Number,
    default: 0
  },
  totalSpent: {
    type: Number,
    default: 0
  },
  lastVisit: Date,
  notes: String,
  tags: [{
    type: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for search
guestSchema.index({ name: 'text', email: 'text', phone: 'text' });
guestSchema.index({ 'document.number': 1 });

// Update timestamp on save
guestSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Format phone for WhatsApp
guestSchema.methods.getWhatsAppNumber = function() {
  const phone = this.whatsapp || this.phone;
  // Remove all non-numeric characters
  let cleaned = phone.replace(/\D/g, '');
  
  // Add Brazil country code if not present
  if (cleaned.length === 10 || cleaned.length === 11) {
    cleaned = '55' + cleaned;
  }
  
  return cleaned;
};

// Update guest statistics
guestSchema.methods.updateStatistics = async function() {
  const Booking = mongoose.model('Booking');
  
  const bookings = await Booking.find({
    guest: this._id,
    status: { $in: ['completed', 'checkedOut'] }
  });
  
  this.totalStays = bookings.length;
  this.totalSpent = bookings.reduce((sum, booking) => sum + (booking.totalAmount || 0), 0);
  
  if (bookings.length > 0) {
    const lastBooking = bookings.sort((a, b) => b.checkOut - a.checkOut)[0];
    this.lastVisit = lastBooking.checkOut;
  }
  
  await this.save();
};

module.exports = mongoose.model('Guest', guestSchema);