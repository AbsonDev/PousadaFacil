const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all rooms
router.get('/', authMiddleware, (req, res) => {
  db.all('SELECT * FROM rooms ORDER BY number', (err, rooms) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar quartos' });
    }
    res.json(rooms);
  });
});

// Get room by ID
router.get('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM rooms WHERE id = ?', [id], (err, room) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar quarto' });
    }
    if (!room) {
      return res.status(404).json({ error: 'Quarto não encontrado' });
    }
    res.json(room);
  });
});

// Get room availability
router.get('/:id/availability', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { start_date, end_date } = req.query;
  
  const query = `
    SELECT * FROM reservations 
    WHERE room_id = ? 
    AND status != 'cancelled'
    AND (
      (check_in <= ? AND check_out > ?) OR
      (check_in < ? AND check_out >= ?) OR
      (check_in >= ? AND check_out <= ?)
    )
  `;
  
  db.all(query, [id, end_date, start_date, end_date, start_date, start_date, end_date], (err, reservations) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao verificar disponibilidade' });
    }
    
    const isAvailable = reservations.length === 0;
    res.json({ available: isAvailable, reservations });
  });
});

// Create room
router.post('/', [
  authMiddleware,
  body('number').notEmpty().withMessage('Número do quarto é obrigatório'),
  body('name').notEmpty().withMessage('Nome é obrigatório'),
  body('type').notEmpty().withMessage('Tipo é obrigatório'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacidade deve ser maior que 0'),
  body('price_per_night').isFloat({ min: 0 }).withMessage('Preço deve ser maior que 0')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { number, name, type, capacity, price_per_night, amenities } = req.body;

  db.run(
    'INSERT INTO rooms (number, name, type, capacity, price_per_night, amenities) VALUES (?, ?, ?, ?, ?, ?)',
    [number, name, type, capacity, price_per_night, amenities || ''],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: 'Número do quarto já existe' });
        }
        return res.status(500).json({ error: 'Erro ao criar quarto' });
      }
      
      res.status(201).json({
        id: this.lastID,
        number,
        name,
        type,
        capacity,
        price_per_night,
        amenities
      });
    }
  );
});

// Update room
router.put('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { number, name, type, capacity, price_per_night, status, amenities } = req.body;

  const updates = [];
  const values = [];

  if (number) { updates.push('number = ?'); values.push(number); }
  if (name) { updates.push('name = ?'); values.push(name); }
  if (type) { updates.push('type = ?'); values.push(type); }
  if (capacity) { updates.push('capacity = ?'); values.push(capacity); }
  if (price_per_night) { updates.push('price_per_night = ?'); values.push(price_per_night); }
  if (status) { updates.push('status = ?'); values.push(status); }
  if (amenities !== undefined) { updates.push('amenities = ?'); values.push(amenities); }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'Nenhum campo para atualizar' });
  }

  values.push(id);

  db.run(
    `UPDATE rooms SET ${updates.join(', ')} WHERE id = ?`,
    values,
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erro ao atualizar quarto' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Quarto não encontrado' });
      }
      res.json({ message: 'Quarto atualizado com sucesso' });
    }
  );
});

// Delete room
router.delete('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;

  // Check if room has active reservations
  db.get(
    'SELECT COUNT(*) as count FROM reservations WHERE room_id = ? AND status IN ("confirmed", "checked_in")',
    [id],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Erro ao verificar reservas' });
      }
      
      if (result.count > 0) {
        return res.status(400).json({ error: 'Não é possível excluir quarto com reservas ativas' });
      }

      db.run('DELETE FROM rooms WHERE id = ?', [id], function(err) {
        if (err) {
          return res.status(500).json({ error: 'Erro ao excluir quarto' });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Quarto não encontrado' });
        }
        res.json({ message: 'Quarto excluído com sucesso' });
      });
    }
  );
});

module.exports = router;