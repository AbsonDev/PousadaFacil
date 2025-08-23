const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingCode: {
    type: String,
    unique: true,
    required: true
  },
  guest: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Guest',
    required: true
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  checkIn: {
    type: Date,
    required: [true, 'Data de check-in é obrigatória']
  },
  checkOut: {
    type: Date,
    required: [true, 'Data de check-out é obrigatória']
  },
  actualCheckIn: Date,
  actualCheckOut: Date,
  adults: {
    type: Number,
    required: true,
    min: 1
  },
  children: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'checkedIn', 'checkedOut', 'noShow'],
    default: 'pending'
  },
  source: {
    type: String,
    enum: ['direct', 'booking.com', 'airbnb', 'phone', 'whatsapp', 'website', 'other'],
    default: 'direct'
  },
  pricing: {
    roomRate: {
      type: Number,
      required: true
    },
    numberOfNights: Number,
    subtotal: Number,
    discountPercentage: {
      type: Number,
      default: 0
    },
    discountAmount: {
      type: Number,
      default: 0
    },
    additionalCharges: [{
      description: String,
      amount: Number,
      date: Date
    }],
    totalAmount: {
      type: Number,
      required: true
    }
  },
  payment: {
    method: {
      type: String,
      enum: ['pix', 'cash', 'credit_card', 'debit_card', 'bank_transfer'],
      default: 'pix'
    },
    status: {
      type: String,
      enum: ['pending', 'partial', 'paid', 'refunded'],
      default: 'pending'
    },
    paidAmount: {
      type: Number,
      default: 0
    },
    transactions: [{
      amount: Number,
      method: String,
      date: Date,
      reference: String,
      notes: String
    }]
  },
  specialRequests: String,
  internalNotes: String,
  cancellationReason: String,
  cancellationDate: Date,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  modifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Generate booking code before saving
bookingSchema.pre('save', async function(next) {
  if (!this.bookingCode) {
    const date = new Date();
    const year = date.getFullYear().toString().substr(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    this.bookingCode = `PF${year}${month}${random}`;
  }
  
  // Calculate number of nights
  if (this.checkIn && this.checkOut) {
    const nights = Math.ceil((this.checkOut - this.checkIn) / (1000 * 60 * 60 * 24));
    this.pricing.numberOfNights = nights;
    
    // Calculate subtotal if not set
    if (!this.pricing.subtotal) {
      this.pricing.subtotal = this.pricing.roomRate * nights;
    }
    
    // Calculate total amount
    const additionalChargesTotal = this.pricing.additionalCharges.reduce((sum, charge) => sum + charge.amount, 0);
    this.pricing.totalAmount = this.pricing.subtotal - this.pricing.discountAmount + additionalChargesTotal;
  }
  
  this.updatedAt = Date.now();
  next();
});

// Validate dates
bookingSchema.pre('save', function(next) {
  if (this.checkOut <= this.checkIn) {
    next(new Error('Data de check-out deve ser posterior à data de check-in'));
  }
  next();
});

// Method to calculate balance
bookingSchema.methods.getBalance = function() {
  return this.pricing.totalAmount - this.payment.paidAmount;
};

// Method to add payment
bookingSchema.methods.addPayment = async function(amount, method, reference = '', notes = '') {
  this.payment.transactions.push({
    amount,
    method,
    date: new Date(),
    reference,
    notes
  });
  
  this.payment.paidAmount += amount;
  
  if (this.payment.paidAmount >= this.pricing.totalAmount) {
    this.payment.status = 'paid';
  } else if (this.payment.paidAmount > 0) {
    this.payment.status = 'partial';
  }
  
  await this.save();
  return this;
};

// Method to check if can be cancelled
bookingSchema.methods.canBeCancelled = function() {
  return ['pending', 'confirmed'].includes(this.status);
};

// Virtual populate for related data
bookingSchema.virtual('nights').get(function() {
  if (this.checkIn && this.checkOut) {
    return Math.ceil((this.checkOut - this.checkIn) / (1000 * 60 * 60 * 24));
  }
  return 0;
});

module.exports = mongoose.model('Booking', bookingSchema);