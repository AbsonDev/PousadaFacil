const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get dashboard statistics
router.get('/stats', authMiddleware, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  
  const stats = {};
  let completed = 0;
  const totalQueries = 8;

  // Total rooms
  db.get('SELECT COUNT(*) as total FROM rooms', (err, result) => {
    stats.total_rooms = result?.total || 0;
    checkComplete();
  });

  // Occupied rooms today
  db.get(
    `SELECT COUNT(DISTINCT room_id) as occupied FROM reservations 
     WHERE ? BETWEEN check_in AND check_out 
     AND status IN ('confirmed', 'checked_in')`,
    [today],
    (err, result) => {
      stats.occupied_rooms = result?.occupied || 0;
      checkComplete();
    }
  );

  // Today's check-ins
  db.get(
    `SELECT COUNT(*) as checkins FROM reservations 
     WHERE check_in = ? AND status = 'confirmed'`,
    [today],
    (err, result) => {
      stats.todays_checkins = result?.checkins || 0;
      checkComplete();
    }
  );

  // Today's check-outs
  db.get(
    `SELECT COUNT(*) as checkouts FROM reservations 
     WHERE check_out = ? AND status = 'checked_in'`,
    [today],
    (err, result) => {
      stats.todays_checkouts = result?.checkouts || 0;
      checkComplete();
    }
  );

  // Monthly revenue
  db.get(
    `SELECT COALESCE(SUM(amount), 0) as revenue FROM transactions 
     WHERE type = 'income' AND date >= ?`,
    [startOfMonth],
    (err, result) => {
      stats.monthly_revenue = result?.revenue || 0;
      checkComplete();
    }
  );

  // Monthly expenses
  db.get(
    `SELECT COALESCE(SUM(amount), 0) as expenses FROM transactions 
     WHERE type = 'expense' AND date >= ?`,
    [startOfMonth],
    (err, result) => {
      stats.monthly_expenses = result?.expenses || 0;
      checkComplete();
    }
  );

  // Pending reservations
  db.get(
    `SELECT COUNT(*) as pending FROM reservations 
     WHERE status = 'pending'`,
    (err, result) => {
      stats.pending_reservations = result?.pending || 0;
      checkComplete();
    }
  );

  // Total guests
  db.get('SELECT COUNT(*) as total FROM guests', (err, result) => {
    stats.total_guests = result?.total || 0;
    checkComplete();
  });

  function checkComplete() {
    completed++;
    if (completed === totalQueries) {
      stats.occupancy_rate = stats.total_rooms > 0 
        ? Math.round((stats.occupied_rooms / stats.total_rooms) * 100) 
        : 0;
      stats.monthly_profit = stats.monthly_revenue - stats.monthly_expenses;
      res.json(stats);
    }
  }
});

// Get calendar data for the month
router.get('/calendar', authMiddleware, (req, res) => {
  const { year, month } = req.query;
  
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = `${year}-${String(month).padStart(2, '0')}-31`;
  
  const query = `
    SELECT r.*, g.name as guest_name, rm.number as room_number, rm.name as room_name
    FROM reservations r
    JOIN guests g ON r.guest_id = g.id
    JOIN rooms rm ON r.room_id = rm.id
    WHERE (
      (r.check_in >= ? AND r.check_in <= ?) OR
      (r.check_out >= ? AND r.check_out <= ?) OR
      (r.check_in < ? AND r.check_out > ?)
    )
    AND r.status != 'cancelled'
    ORDER BY r.check_in
  `;
  
  db.all(query, [startDate, endDate, startDate, endDate, startDate, endDate], (err, reservations) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar dados do calendário' });
    }
    res.json(reservations);
  });
});

// Get recent activities
router.get('/activities', authMiddleware, (req, res) => {
  const limit = req.query.limit || 10;
  
  const activities = [];
  let completed = 0;

  // Recent reservations
  db.all(
    `SELECT 'reservation' as type, id, created_at, 
     'Nova reserva criada' as description,
     (SELECT name FROM guests WHERE id = guest_id) as guest_name
     FROM reservations 
     ORDER BY created_at DESC LIMIT ?`,
    [limit],
    (err, reservations) => {
      if (!err) {
        reservations.forEach(r => {
          activities.push({
            type: 'reservation',
            description: `Nova reserva para ${r.guest_name}`,
            date: r.created_at,
            id: r.id
          });
        });
      }
      checkComplete();
    }
  );

  // Recent transactions
  db.all(
    `SELECT 'transaction' as type, id, created_at, type as trans_type,
     description, amount
     FROM transactions 
     ORDER BY created_at DESC LIMIT ?`,
    [limit],
    (err, transactions) => {
      if (!err) {
        transactions.forEach(t => {
          activities.push({
            type: 'transaction',
            description: `${t.trans_type === 'income' ? 'Receita' : 'Despesa'}: ${t.description} - R$ ${t.amount}`,
            date: t.created_at,
            id: t.id
          });
        });
      }
      checkComplete();
    }
  );

  function checkComplete() {
    completed++;
    if (completed === 2) {
      // Sort by date and limit
      activities.sort((a, b) => new Date(b.date) - new Date(a.date));
      res.json(activities.slice(0, limit));
    }
  }
});

// Get revenue chart data
router.get('/revenue-chart', authMiddleware, (req, res) => {
  const { days = 30 } = req.query;
  
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const query = `
    SELECT date, 
           SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
           SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
    FROM transactions
    WHERE date >= ? AND date <= ?
    GROUP BY date
    ORDER BY date
  `;
  
  db.all(
    query, 
    [startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]], 
    (err, data) => {
      if (err) {
        return res.status(500).json({ error: 'Erro ao buscar dados do gráfico' });
      }
      res.json(data);
    }
  );
});

module.exports = router;