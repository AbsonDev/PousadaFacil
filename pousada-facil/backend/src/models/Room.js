const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  number: {
    type: String,
    required: [true, 'Número do quarto é obrigatório'],
    unique: true
  },
  name: {
    type: String,
    required: [true, 'Nome do quarto é obrigatório']
  },
  type: {
    type: String,
    enum: ['single', 'double', 'triple', 'suite', 'family'],
    required: true
  },
  capacity: {
    adults: {
      type: Number,
      required: true,
      min: 1
    },
    children: {
      type: Number,
      default: 0
    }
  },
  price: {
    daily: {
      type: Number,
      required: [true, 'Preço da diária é obrigatório']
    },
    weekend: {
      type: Number
    },
    holiday: {
      type: Number
    }
  },
  amenities: [{
    type: String
  }],
  description: String,
  images: [{
    url: String,
    caption: String
  }],
  status: {
    type: String,
    enum: ['available', 'occupied', 'maintenance', 'cleaning'],
    default: 'available'
  },
  floor: Number,
  isActive: {
    type: Boolean,
    default: true
  },
  notes: String,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
roomSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for current price based on date
roomSchema.virtual('currentPrice').get(function() {
  const today = new Date();
  const dayOfWeek = today.getDay();
  
  // Weekend (Friday, Saturday, Sunday)
  if (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0) {
    return this.price.weekend || this.price.daily;
  }
  
  return this.price.daily;
});

// Method to check availability for date range
roomSchema.methods.checkAvailability = async function(checkIn, checkOut, bookingId = null) {
  const Booking = mongoose.model('Booking');
  
  const query = {
    room: this._id,
    status: { $in: ['confirmed', 'checkedIn'] },
    $or: [
      { checkIn: { $lt: checkOut, $gte: checkIn } },
      { checkOut: { $gt: checkIn, $lte: checkOut } },
      { checkIn: { $lte: checkIn }, checkOut: { $gte: checkOut } }
    ]
  };
  
  if (bookingId) {
    query._id = { $ne: bookingId };
  }
  
  const conflictingBookings = await Booking.find(query);
  return conflictingBookings.length === 0;
};

module.exports = mongoose.model('Room', roomSchema);