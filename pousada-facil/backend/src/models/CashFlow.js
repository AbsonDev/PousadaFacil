const mongoose = require('mongoose');

const cashFlowSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['income', 'expense'],
    required: [true, 'Tipo de transação é obrigatório']
  },
  category: {
    type: String,
    required: [true, 'Categoria é obrigatória'],
    enum: [
      // Income categories
      'booking', 'service', 'product', 'other_income',
      // Expense categories
      'salary', 'supplier', 'maintenance', 'cleaning', 
      'utilities', 'marketing', 'taxes', 'other_expense'
    ]
  },
  description: {
    type: String,
    required: [true, 'Descrição é obrigatória']
  },
  amount: {
    type: Number,
    required: [true, 'Valor é obrigatório'],
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['pix', 'cash', 'credit_card', 'debit_card', 'bank_transfer', 'check'],
    required: true
  },
  date: {
    type: Date,
    required: [true, 'Data é obrigatória'],
    default: Date.now
  },
  dueDate: Date,
  isPaid: {
    type: Boolean,
    default: true
  },
  paidDate: Date,
  reference: {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    guest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Guest'
    },
    supplier: String,
    invoice: String
  },
  attachments: [{
    filename: String,
    url: String,
    uploadDate: Date
  }],
  notes: String,
  tags: [{
    type: String
  }],
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringDetails: {
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'yearly']
    },
    endDate: Date,
    nextDueDate: Date
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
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

// Index for performance
cashFlowSchema.index({ date: -1 });
cashFlowSchema.index({ type: 1, category: 1 });
cashFlowSchema.index({ isPaid: 1, dueDate: 1 });

// Update timestamp
cashFlowSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Set paid date if paid
  if (this.isPaid && !this.paidDate) {
    this.paidDate = new Date();
  }
  
  next();
});

// Static method to get balance
cashFlowSchema.statics.getBalance = async function(startDate, endDate) {
  const pipeline = [
    {
      $match: {
        date: {
          $gte: startDate || new Date(0),
          $lte: endDate || new Date()
        },
        isPaid: true
      }
    },
    {
      $group: {
        _id: '$type',
        total: { $sum: '$amount' }
      }
    }
  ];
  
  const results = await this.aggregate(pipeline);
  
  const income = results.find(r => r._id === 'income')?.total || 0;
  const expense = results.find(r => r._id === 'expense')?.total || 0;
  
  return {
    income,
    expense,
    balance: income - expense
  };
};

// Static method to get monthly summary
cashFlowSchema.statics.getMonthlySummary = async function(year, month) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);
  
  const pipeline = [
    {
      $match: {
        date: {
          $gte: startDate,
          $lte: endDate
        },
        isPaid: true
      }
    },
    {
      $group: {
        _id: {
          type: '$type',
          category: '$category'
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: {
        '_id.type': 1,
        total: -1
      }
    }
  ];
  
  const results = await this.aggregate(pipeline);
  
  const summary = {
    income: {},
    expense: {},
    totals: {
      income: 0,
      expense: 0,
      balance: 0
    }
  };
  
  results.forEach(item => {
    const type = item._id.type;
    const category = item._id.category;
    
    summary[type][category] = {
      total: item.total,
      count: item.count
    };
    
    summary.totals[type] += item.total;
  });
  
  summary.totals.balance = summary.totals.income - summary.totals.expense;
  
  return summary;
};

// Method to create recurring entries
cashFlowSchema.methods.createNextRecurring = async function() {
  if (!this.isRecurring || !this.recurringDetails.frequency) {
    return null;
  }
  
  const nextDate = new Date(this.dueDate || this.date);
  
  switch (this.recurringDetails.frequency) {
    case 'daily':
      nextDate.setDate(nextDate.getDate() + 1);
      break;
    case 'weekly':
      nextDate.setDate(nextDate.getDate() + 7);
      break;
    case 'monthly':
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case 'yearly':
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
  }
  
  // Check if next date is beyond end date
  if (this.recurringDetails.endDate && nextDate > this.recurringDetails.endDate) {
    return null;
  }
  
  // Create new entry
  const Model = this.constructor;
  const newEntry = new Model({
    ...this.toObject(),
    _id: undefined,
    date: nextDate,
    dueDate: nextDate,
    isPaid: false,
    paidDate: undefined,
    createdAt: undefined,
    updatedAt: undefined
  });
  
  await newEntry.save();
  
  // Update current entry with next due date
  this.recurringDetails.nextDueDate = nextDate;
  await this.save();
  
  return newEntry;
};

module.exports = mongoose.model('CashFlow', cashFlowSchema);