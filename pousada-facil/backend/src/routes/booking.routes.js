const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Guest = require('../models/Guest');
const CashFlow = require('../models/CashFlow');
const { protect, authorize } = require('../middleware/auth');

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false, 
      errors: errors.array() 
    });
  }
  next();
};

// @route   GET /api/bookings
// @desc    Get all bookings with filters
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const {
      status,
      startDate,
      endDate,
      roomId,
      guestId,
      page = 1,
      limit = 20,
      sort = '-createdAt'
    } = req.query;

    // Build query
    const queryObj = {};
    
    if (status) {
      queryObj.status = status;
    }
    
    if (startDate || endDate) {
      queryObj.checkIn = {};
      if (startDate) queryObj.checkIn.$gte = new Date(startDate);
      if (endDate) queryObj.checkIn.$lte = new Date(endDate);
    }
    
    if (roomId) queryObj.room = roomId;
    if (guestId) queryObj.guest = guestId;

    // Execute query with pagination
    const skip = (page - 1) * limit;
    
    const bookings = await Booking
      .find(queryObj)
      .populate('guest', 'name email phone')
      .populate('room', 'number name type')
      .sort(sort)
      .limit(limit * 1)
      .skip(skip);

    // Get total count
    const total = await Booking.countDocuments(queryObj);

    res.json({
      success: true,
      data: bookings,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar reservas',
      error: error.message
    });
  }
});

// @route   GET /api/bookings/calendar
// @desc    Get bookings for calendar view
// @access  Private
router.get('/calendar', protect, async (req, res) => {
  try {
    const { month, year } = req.query;
    
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const bookings = await Booking
      .find({
        $or: [
          { checkIn: { $gte: startDate, $lte: endDate } },
          { checkOut: { $gte: startDate, $lte: endDate } },
          { checkIn: { $lte: startDate }, checkOut: { $gte: endDate } }
        ],
        status: { $nin: ['cancelled'] }
      })
      .populate('guest', 'name phone')
      .populate('room', 'number name type')
      .select('bookingCode checkIn checkOut status room guest pricing.totalAmount payment.status');

    res.json({
      success: true,
      data: bookings
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar calendário de reservas',
      error: error.message
    });
  }
});

// @route   GET /api/bookings/:id
// @desc    Get single booking
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking
      .findById(req.params.id)
      .populate('guest')
      .populate('room')
      .populate('createdBy', 'name email')
      .populate('modifiedBy', 'name email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva não encontrada'
      });
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar reserva',
      error: error.message
    });
  }
});

// @route   POST /api/bookings
// @desc    Create new booking
// @access  Private
router.post('/', protect, [
  body('guestId').notEmpty().withMessage('Hóspede é obrigatório'),
  body('roomId').notEmpty().withMessage('Quarto é obrigatório'),
  body('checkIn').isISO8601().withMessage('Data de check-in inválida'),
  body('checkOut').isISO8601().withMessage('Data de check-out inválida'),
  body('adults').isInt({ min: 1 }).withMessage('Número de adultos inválido'),
  body('pricing.roomRate').isFloat({ min: 0 }).withMessage('Valor da diária inválido'),
], validateRequest, async (req, res) => {
  try {
    const {
      guestId,
      roomId,
      checkIn,
      checkOut,
      adults,
      children = 0,
      pricing,
      payment,
      specialRequests,
      source = 'direct'
    } = req.body;

    // Check if room exists
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Quarto não encontrado'
      });
    }

    // Check room availability
    const isAvailable = await room.checkAvailability(new Date(checkIn), new Date(checkOut));
    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Quarto não está disponível para este período'
      });
    }

    // Check if guest exists
    const guest = await Guest.findById(guestId);
    if (!guest) {
      return res.status(404).json({
        success: false,
        message: 'Hóspede não encontrado'
      });
    }

    // Create booking
    const booking = await Booking.create({
      guest: guestId,
      room: roomId,
      checkIn: new Date(checkIn),
      checkOut: new Date(checkOut),
      adults,
      children,
      status: 'confirmed',
      source,
      pricing,
      payment: payment || { method: 'pix', status: 'pending' },
      specialRequests,
      createdBy: req.user.id
    });

    // Populate references
    await booking.populate('guest', 'name email phone');
    await booking.populate('room', 'number name type');

    // Send WhatsApp confirmation (if configured)
    // This would be implemented with WhatsApp API integration

    res.status(201).json({
      success: true,
      data: booking,
      message: 'Reserva criada com sucesso'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar reserva',
      error: error.message
    });
  }
});

// @route   PUT /api/bookings/:id
// @desc    Update booking
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva não encontrada'
      });
    }

    // Don't allow updates to cancelled bookings
    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Não é possível atualizar uma reserva cancelada'
      });
    }

    // If dates or room changed, check availability
    if (req.body.roomId || req.body.checkIn || req.body.checkOut) {
      const roomId = req.body.roomId || booking.room;
      const checkIn = req.body.checkIn ? new Date(req.body.checkIn) : booking.checkIn;
      const checkOut = req.body.checkOut ? new Date(req.body.checkOut) : booking.checkOut;

      const room = await Room.findById(roomId);
      const isAvailable = await room.checkAvailability(checkIn, checkOut, booking._id);
      
      if (!isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Quarto não está disponível para este período'
        });
      }
    }

    // Update booking
    req.body.modifiedBy = req.user.id;
    const updatedBooking = await Booking
      .findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
      })
      .populate('guest', 'name email phone')
      .populate('room', 'number name type');

    res.json({
      success: true,
      data: updatedBooking,
      message: 'Reserva atualizada com sucesso'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao atualizar reserva',
      error: error.message
    });
  }
});

// @route   PUT /api/bookings/:id/status
// @desc    Update booking status
// @access  Private
router.put('/:id/status', protect, [
  body('status').isIn(['confirmed', 'cancelled', 'checkedIn', 'checkedOut', 'noShow'])
    .withMessage('Status inválido'),
], validateRequest, async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva não encontrada'
      });
    }

    // Handle status-specific logic
    const updates = { status, modifiedBy: req.user.id };

    switch (status) {
      case 'checkedIn':
        updates.actualCheckIn = new Date();
        // Update room status
        await Room.findByIdAndUpdate(booking.room, { status: 'occupied' });
        break;
        
      case 'checkedOut':
        updates.actualCheckOut = new Date();
        // Update room status
        await Room.findByIdAndUpdate(booking.room, { status: 'cleaning' });
        // Update guest statistics
        const guest = await Guest.findById(booking.guest);
        await guest.updateStatistics();
        break;
        
      case 'cancelled':
        if (!booking.canBeCancelled()) {
          return res.status(400).json({
            success: false,
            message: 'Esta reserva não pode ser cancelada'
          });
        }
        updates.cancellationDate = new Date();
        updates.cancellationReason = req.body.cancellationReason;
        break;
    }

    const updatedBooking = await Booking
      .findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true
      })
      .populate('guest', 'name email phone')
      .populate('room', 'number name type');

    res.json({
      success: true,
      data: updatedBooking,
      message: `Status atualizado para ${status}`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao atualizar status',
      error: error.message
    });
  }
});

// @route   POST /api/bookings/:id/payment
// @desc    Add payment to booking
// @access  Private
router.post('/:id/payment', protect, [
  body('amount').isFloat({ min: 0 }).withMessage('Valor inválido'),
  body('method').isIn(['pix', 'cash', 'credit_card', 'debit_card', 'bank_transfer'])
    .withMessage('Método de pagamento inválido'),
], validateRequest, async (req, res) => {
  try {
    const { amount, method, reference, notes } = req.body;
    
    const booking = await Booking
      .findById(req.params.id)
      .populate('guest', 'name')
      .populate('room', 'number');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva não encontrada'
      });
    }

    // Add payment
    await booking.addPayment(amount, method, reference, notes);

    // Create cash flow entry
    await CashFlow.create({
      type: 'income',
      category: 'booking',
      description: `Pagamento reserva ${booking.bookingCode} - ${booking.guest.name} - Quarto ${booking.room.number}`,
      amount,
      paymentMethod: method,
      date: new Date(),
      isPaid: true,
      reference: {
        booking: booking._id,
        guest: booking.guest._id
      },
      createdBy: req.user.id
    });

    res.json({
      success: true,
      data: booking,
      message: 'Pagamento registrado com sucesso'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao registrar pagamento',
      error: error.message
    });
  }
});

// @route   GET /api/bookings/check-availability
// @desc    Check room availability for date range
// @access  Private
router.get('/check-availability', protect, [
  query('roomId').notEmpty().withMessage('Quarto é obrigatório'),
  query('checkIn').isISO8601().withMessage('Data de check-in inválida'),
  query('checkOut').isISO8601().withMessage('Data de check-out inválida'),
], validateRequest, async (req, res) => {
  try {
    const { roomId, checkIn, checkOut, bookingId } = req.query;

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Quarto não encontrado'
      });
    }

    const isAvailable = await room.checkAvailability(
      new Date(checkIn),
      new Date(checkOut),
      bookingId
    );

    res.json({
      success: true,
      available: isAvailable,
      room: {
        id: room._id,
        number: room.number,
        name: room.name,
        type: room.type,
        price: room.price
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao verificar disponibilidade',
      error: error.message
    });
  }
});

// @route   DELETE /api/bookings/:id
// @desc    Delete booking (soft delete by cancelling)
// @access  Private - Admin only
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Reserva não encontrada'
      });
    }

    booking.status = 'cancelled';
    booking.cancellationDate = new Date();
    booking.cancellationReason = 'Deletado pelo administrador';
    booking.modifiedBy = req.user.id;
    
    await booking.save();

    res.json({
      success: true,
      message: 'Reserva cancelada com sucesso'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erro ao cancelar reserva',
      error: error.message
    });
  }
});

module.exports = router;