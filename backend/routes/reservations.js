const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all reservations
router.get('/', authMiddleware, (req, res) => {
  const { status, start_date, end_date } = req.query;
  
  let query = `
    SELECT r.*, g.name as guest_name, g.phone as guest_phone, 
           rm.number as room_number, rm.name as room_name
    FROM reservations r
    JOIN guests g ON r.guest_id = g.id
    JOIN rooms rm ON r.room_id = rm.id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    query += ' AND r.status = ?';
    params.push(status);
  }

  if (start_date) {
    query += ' AND r.check_in >= ?';
    params.push(start_date);
  }

  if (end_date) {
    query += ' AND r.check_out <= ?';
    params.push(end_date);
  }

  query += ' ORDER BY r.check_in DESC';

  db.all(query, params, (err, reservations) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar reservas' });
    }
    res.json(reservations);
  });
});

// Get today's check-ins and check-outs
router.get('/today', authMiddleware, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  
  const query = `
    SELECT r.*, g.name as guest_name, g.phone as guest_phone, 
           rm.number as room_number, rm.name as room_name,
           CASE 
             WHEN r.check_in = ? THEN 'check_in'
             WHEN r.check_out = ? THEN 'check_out'
           END as action
    FROM reservations r
    JOIN guests g ON r.guest_id = g.id
    JOIN rooms rm ON r.room_id = rm.id
    WHERE (r.check_in = ? OR r.check_out = ?)
    AND r.status IN ('confirmed', 'checked_in')
    ORDER BY action DESC, rm.number
  `;

  db.all(query, [today, today, today, today], (err, reservations) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar reservas do dia' });
    }
    res.json(reservations);
  });
});

// Get reservation by ID
router.get('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  
  const query = `
    SELECT r.*, g.*, rm.number as room_number, rm.name as room_name, rm.type as room_type
    FROM reservations r
    JOIN guests g ON r.guest_id = g.id
    JOIN rooms rm ON r.room_id = rm.id
    WHERE r.id = ?
  `;
  
  db.get(query, [id], (err, reservation) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar reserva' });
    }
    if (!reservation) {
      return res.status(404).json({ error: 'Reserva não encontrada' });
    }
    res.json(reservation);
  });
});

// Create reservation
router.post('/', [
  authMiddleware,
  body('room_id').isInt().withMessage('ID do quarto é obrigatório'),
  body('guest_id').isInt().withMessage('ID do hóspede é obrigatório'),
  body('check_in').isISO8601().withMessage('Data de check-in inválida'),
  body('check_out').isISO8601().withMessage('Data de check-out inválida'),
  body('total_amount').isFloat({ min: 0 }).withMessage('Valor total inválido')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { 
    room_id, guest_id, check_in, check_out, 
    adults, children, total_amount, paid_amount, 
    payment_method, notes 
  } = req.body;

  // Check room availability
  const availabilityQuery = `
    SELECT * FROM reservations 
    WHERE room_id = ? 
    AND status NOT IN ('cancelled')
    AND (
      (check_in <= ? AND check_out > ?) OR
      (check_in < ? AND check_out >= ?) OR
      (check_in >= ? AND check_out <= ?)
    )
  `;
  
  db.all(availabilityQuery, 
    [room_id, check_out, check_in, check_out, check_in, check_in, check_out], 
    (err, conflicts) => {
      if (err) {
        return res.status(500).json({ error: 'Erro ao verificar disponibilidade' });
      }
      
      if (conflicts.length > 0) {
        return res.status(400).json({ error: 'Quarto não disponível para as datas selecionadas' });
      }

      // Create reservation
      db.run(
        `INSERT INTO reservations (
          room_id, guest_id, check_in, check_out, adults, children, 
          total_amount, paid_amount, status, payment_method, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          room_id, guest_id, check_in, check_out, 
          adults || 1, children || 0, total_amount, 
          paid_amount || 0, 'confirmed', payment_method, notes
        ],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Erro ao criar reserva' });
          }
          
          // If payment was made, create a transaction
          if (paid_amount > 0) {
            db.run(
              `INSERT INTO transactions (
                type, category, description, amount, reservation_id, payment_method, date
              ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                'income', 'Hospedagem', 
                `Pagamento reserva #${this.lastID}`, 
                paid_amount, this.lastID, payment_method, check_in
              ]
            );
          }
          
          res.status(201).json({
            id: this.lastID,
            message: 'Reserva criada com sucesso'
          });
        }
      );
    }
  );
});

// Update reservation
router.put('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { 
    status, paid_amount, payment_method, notes, 
    adults, children, check_in, check_out 
  } = req.body;

  const updates = [];
  const values = [];

  if (status) { updates.push('status = ?'); values.push(status); }
  if (paid_amount !== undefined) { updates.push('paid_amount = ?'); values.push(paid_amount); }
  if (payment_method) { updates.push('payment_method = ?'); values.push(payment_method); }
  if (notes !== undefined) { updates.push('notes = ?'); values.push(notes); }
  if (adults) { updates.push('adults = ?'); values.push(adults); }
  if (children !== undefined) { updates.push('children = ?'); values.push(children); }
  if (check_in) { updates.push('check_in = ?'); values.push(check_in); }
  if (check_out) { updates.push('check_out = ?'); values.push(check_out); }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'Nenhum campo para atualizar' });
  }

  values.push(id);

  db.run(
    `UPDATE reservations SET ${updates.join(', ')} WHERE id = ?`,
    values,
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erro ao atualizar reserva' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Reserva não encontrada' });
      }
      res.json({ message: 'Reserva atualizada com sucesso' });
    }
  );
});

// Cancel reservation
router.post('/:id/cancel', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  db.run(
    'UPDATE reservations SET status = ?, notes = notes || ? WHERE id = ?',
    ['cancelled', `\nCancelado: ${reason || 'Sem motivo especificado'}`, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erro ao cancelar reserva' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Reserva não encontrada' });
      }
      res.json({ message: 'Reserva cancelada com sucesso' });
    }
  );
});

// Check-in
router.post('/:id/checkin', authMiddleware, (req, res) => {
  const { id } = req.params;

  db.run(
    'UPDATE reservations SET status = ? WHERE id = ? AND status = ?',
    ['checked_in', id, 'confirmed'],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erro ao fazer check-in' });
      }
      if (this.changes === 0) {
        return res.status(400).json({ error: 'Reserva não encontrada ou não confirmada' });
      }
      res.json({ message: 'Check-in realizado com sucesso' });
    }
  );
});

// Check-out
router.post('/:id/checkout', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { final_amount, payment_method } = req.body;

  db.get('SELECT * FROM reservations WHERE id = ?', [id], (err, reservation) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar reserva' });
    }
    if (!reservation) {
      return res.status(404).json({ error: 'Reserva não encontrada' });
    }

    const amountDue = reservation.total_amount - reservation.paid_amount;
    const finalPayment = final_amount || amountDue;

    db.run(
      'UPDATE reservations SET status = ?, paid_amount = paid_amount + ? WHERE id = ?',
      ['completed', finalPayment, id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Erro ao fazer check-out' });
        }

        // Create transaction for final payment
        if (finalPayment > 0) {
          db.run(
            `INSERT INTO transactions (
              type, category, description, amount, reservation_id, payment_method, date
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              'income', 'Hospedagem', 
              `Check-out reserva #${id}`, 
              finalPayment, id, payment_method || 'cash', 
              new Date().toISOString().split('T')[0]
            ]
          );
        }

        res.json({ message: 'Check-out realizado com sucesso' });
      }
    );
  });
});

module.exports = router;