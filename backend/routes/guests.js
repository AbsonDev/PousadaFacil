const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all guests
router.get('/', authMiddleware, (req, res) => {
  const { search } = req.query;
  let query = 'SELECT * FROM guests';
  const params = [];

  if (search) {
    query += ' WHERE name LIKE ? OR phone LIKE ? OR email LIKE ?';
    const searchPattern = `%${search}%`;
    params.push(searchPattern, searchPattern, searchPattern);
  }

  query += ' ORDER BY created_at DESC';

  db.all(query, params, (err, guests) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar hóspedes' });
    }
    res.json(guests);
  });
});

// Get guest by ID
router.get('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM guests WHERE id = ?', [id], (err, guest) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar hóspede' });
    }
    if (!guest) {
      return res.status(404).json({ error: 'Hóspede não encontrado' });
    }

    // Get guest's reservations
    db.all(
      `SELECT r.*, rm.number as room_number, rm.name as room_name 
       FROM reservations r 
       JOIN rooms rm ON r.room_id = rm.id 
       WHERE r.guest_id = ? 
       ORDER BY r.check_in DESC`,
      [id],
      (err, reservations) => {
        if (err) {
          return res.status(500).json({ error: 'Erro ao buscar reservas' });
        }
        res.json({ ...guest, reservations });
      }
    );
  });
});

// Create guest
router.post('/', [
  authMiddleware,
  body('name').notEmpty().withMessage('Nome é obrigatório'),
  body('phone').notEmpty().withMessage('Telefone é obrigatório')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, phone, document, address, city, state } = req.body;

  // Check if guest already exists
  db.get(
    'SELECT * FROM guests WHERE phone = ? OR (email IS NOT NULL AND email = ?)',
    [phone, email],
    (err, existingGuest) => {
      if (existingGuest) {
        return res.status(400).json({ 
          error: 'Hóspede já cadastrado com este telefone ou email',
          guest: existingGuest 
        });
      }

      db.run(
        'INSERT INTO guests (name, email, phone, document, address, city, state) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [name, email, phone, document, address, city, state],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Erro ao criar hóspede' });
          }
          
          res.status(201).json({
            id: this.lastID,
            name,
            email,
            phone,
            document,
            address,
            city,
            state
          });
        }
      );
    }
  );
});

// Update guest
router.put('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { name, email, phone, document, address, city, state } = req.body;

  const updates = [];
  const values = [];

  if (name) { updates.push('name = ?'); values.push(name); }
  if (email !== undefined) { updates.push('email = ?'); values.push(email); }
  if (phone) { updates.push('phone = ?'); values.push(phone); }
  if (document !== undefined) { updates.push('document = ?'); values.push(document); }
  if (address !== undefined) { updates.push('address = ?'); values.push(address); }
  if (city !== undefined) { updates.push('city = ?'); values.push(city); }
  if (state !== undefined) { updates.push('state = ?'); values.push(state); }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'Nenhum campo para atualizar' });
  }

  values.push(id);

  db.run(
    `UPDATE guests SET ${updates.join(', ')} WHERE id = ?`,
    values,
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erro ao atualizar hóspede' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Hóspede não encontrado' });
      }
      res.json({ message: 'Hóspede atualizado com sucesso' });
    }
  );
});

// Delete guest
router.delete('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;

  // Check if guest has reservations
  db.get(
    'SELECT COUNT(*) as count FROM reservations WHERE guest_id = ?',
    [id],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Erro ao verificar reservas' });
      }
      
      if (result.count > 0) {
        return res.status(400).json({ error: 'Não é possível excluir hóspede com reservas' });
      }

      db.run('DELETE FROM guests WHERE id = ?', [id], function(err) {
        if (err) {
          return res.status(500).json({ error: 'Erro ao excluir hóspede' });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Hóspede não encontrado' });
        }
        res.json({ message: 'Hóspede excluído com sucesso' });
      });
    }
  );
});

module.exports = router;