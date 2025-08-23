const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Guest = require('../models/Guest');
const CashFlow = require('../models/CashFlow');
const { protect } = require('../middleware/auth');

// @route   GET /api/dashboard/stats
// @desc    Get dashboard statistics
// @access  Private
router.get('/stats', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Get today's check-ins and check-outs
    const todayCheckIns = await Booking.countDocuments({
      checkIn: { $gte: today, $lt: tomorrow },
      status: 'confirmed'
    });
    
    const todayCheckOuts = await Booking.countDocuments({
      checkOut: { $gte: today, $lt: tomorrow },
      status: { $in: ['confirmed', 'checkedIn'] }
    });
    
    // Get occupancy rate
    const totalRooms = await Room.countDocuments({ isActive: true });
    const occupiedRooms = await Room.countDocuments({ status: 'occupied', isActive: true });
    const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;
    
    // Get monthly revenue
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthlyRevenue = await CashFlow.getBalance(startOfMonth, today);
    
    // Get pending payments
    const pendingPayments = await Booking.aggregate([
      { $match: { 'payment.status': { $in: ['pending', 'partial'] } } },
      { $group: { _id: null, total: { $sum: '$pricing.totalAmount' }, count: { $sum: 1 } } }
    ]);
    
    // Get recent bookings
    const recentBookings = await Booking.find()
      .populate('guest', 'name')
      .populate('room', 'number')
      .sort('-createdAt')
      .limit(5)
      .select('bookingCode guest room checkIn checkOut status pricing.totalAmount');
    
    res.json({
      success: true,
      data: {
        todayCheckIns,
        todayCheckOuts,
        occupancyRate: Math.round(occupancyRate),
        totalRooms,
        occupiedRooms,
        monthlyRevenue: monthlyRevenue.income,
        monthlyExpenses: monthlyRevenue.expense,
        monthlyBalance: monthlyRevenue.balance,
        pendingPayments: pendingPayments[0] || { total: 0, count: 0 },
        recentBookings
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar estatísticas', error: error.message });
  }
});

// @route   GET /api/dashboard/occupancy
// @desc    Get occupancy chart data
// @access  Private
router.get('/occupancy', protect, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const totalRooms = await Room.countDocuments({ isActive: true });
    const dates = [];
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dayStart = new Date(d);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(d);
      dayEnd.setHours(23, 59, 59, 999);
      
      const occupiedCount = await Booking.countDocuments({
        status: { $in: ['confirmed', 'checkedIn'] },
        checkIn: { $lte: dayEnd },
        checkOut: { $gt: dayStart }
      });
      
      dates.push({
        date: dayStart.toISOString().split('T')[0],
        occupied: occupiedCount,
        available: totalRooms - occupiedCount,
        rate: totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0
      });
    }
    
    res.json({ success: true, data: dates });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar ocupação', error: error.message });
  }
});

// @route   GET /api/dashboard/revenue
// @desc    Get revenue chart data
// @access  Private
router.get('/revenue', protect, async (req, res) => {
  try {
    const { months = 6 } = req.query;
    const data = [];
    
    for (let i = months - 1; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const year = date.getFullYear();
      const month = date.getMonth();
      
      const summary = await CashFlow.getMonthlySummary(year, month + 1);
      
      data.push({
        month: `${year}-${String(month + 1).padStart(2, '0')}`,
        monthName: date.toLocaleString('pt-BR', { month: 'short' }),
        income: summary.totals.income,
        expense: summary.totals.expense,
        balance: summary.totals.balance
      });
    }
    
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar receita', error: error.message });
  }
});

module.exports = router;