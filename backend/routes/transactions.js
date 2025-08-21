const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all transactions
router.get('/', authMiddleware, (req, res) => {
  const { type, start_date, end_date, category } = req.query;
  
  let query = 'SELECT * FROM transactions WHERE 1=1';
  const params = [];

  if (type) {
    query += ' AND type = ?';
    params.push(type);
  }

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }

  if (start_date) {
    query += ' AND date >= ?';
    params.push(start_date);
  }

  if (end_date) {
    query += ' AND date <= ?';
    params.push(end_date);
  }

  query += ' ORDER BY date DESC, created_at DESC';

  db.all(query, params, (err, transactions) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar transações' });
    }
    res.json(transactions);
  });
});

// Get transaction summary
router.get('/summary', authMiddleware, (req, res) => {
  const { start_date, end_date } = req.query;
  
  let dateFilter = '';
  const params = [];

  if (start_date && end_date) {
    dateFilter = ' WHERE date >= ? AND date <= ?';
    params.push(start_date, end_date);
  } else if (start_date) {
    dateFilter = ' WHERE date >= ?';
    params.push(start_date);
  } else if (end_date) {
    dateFilter = ' WHERE date <= ?';
    params.push(end_date);
  }

  const queries = {
    total_income: `SELECT COALESCE(SUM(amount), 0) as total FROM transactions ${dateFilter} ${dateFilter ? 'AND' : 'WHERE'} type = 'income'`,
    total_expense: `SELECT COALESCE(SUM(amount), 0) as total FROM transactions ${dateFilter} ${dateFilter ? 'AND' : 'WHERE'} type = 'expense'`,
    by_category: `SELECT category, type, SUM(amount) as total FROM transactions ${dateFilter} GROUP BY category, type`,
    by_payment_method: `SELECT payment_method, SUM(amount) as total FROM transactions ${dateFilter} ${dateFilter ? 'AND' : 'WHERE'} type = 'income' GROUP BY payment_method`,
    recent: `SELECT * FROM transactions ${dateFilter} ORDER BY date DESC, created_at DESC LIMIT 10`
  };

  const results = {};
  let completed = 0;
  const totalQueries = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, query]) => {
    db.all(query, params, (err, data) => {
      if (err) {
        console.error(`Error in ${key}:`, err);
        results[key] = null;
      } else {
        results[key] = key.includes('total') ? data[0]?.total || 0 : data;
      }
      
      completed++;
      if (completed === totalQueries) {
        results.balance = (results.total_income || 0) - (results.total_expense || 0);
        res.json(results);
      }
    });
  });
});

// Get transaction by ID
router.get('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM transactions WHERE id = ?', [id], (err, transaction) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar transação' });
    }
    if (!transaction) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }
    res.json(transaction);
  });
});

// Create transaction
router.post('/', [
  authMiddleware,
  body('type').isIn(['income', 'expense']).withMessage('Tipo deve ser income ou expense'),
  body('category').notEmpty().withMessage('Categoria é obrigatória'),
  body('description').notEmpty().withMessage('Descrição é obrigatória'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Valor deve ser maior que 0'),
  body('date').isISO8601().withMessage('Data inválida')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { type, category, description, amount, payment_method, date, reservation_id } = req.body;

  db.run(
    `INSERT INTO transactions (
      type, category, description, amount, payment_method, date, reservation_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [type, category, description, amount, payment_method, date, reservation_id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erro ao criar transação' });
      }
      
      res.status(201).json({
        id: this.lastID,
        type,
        category,
        description,
        amount,
        payment_method,
        date
      });
    }
  );
});

// Update transaction
router.put('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { type, category, description, amount, payment_method, date } = req.body;

  const updates = [];
  const values = [];

  if (type) { updates.push('type = ?'); values.push(type); }
  if (category) { updates.push('category = ?'); values.push(category); }
  if (description) { updates.push('description = ?'); values.push(description); }
  if (amount) { updates.push('amount = ?'); values.push(amount); }
  if (payment_method !== undefined) { updates.push('payment_method = ?'); values.push(payment_method); }
  if (date) { updates.push('date = ?'); values.push(date); }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'Nenhum campo para atualizar' });
  }

  values.push(id);

  db.run(
    `UPDATE transactions SET ${updates.join(', ')} WHERE id = ?`,
    values,
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erro ao atualizar transação' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Transação não encontrada' });
      }
      res.json({ message: 'Transação atualizada com sucesso' });
    }
  );
});

// Delete transaction
router.delete('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;

  // Check if transaction is linked to a reservation
  db.get('SELECT reservation_id FROM transactions WHERE id = ?', [id], (err, transaction) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao verificar transação' });
    }
    if (!transaction) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }
    
    if (transaction.reservation_id) {
      return res.status(400).json({ 
        error: 'Não é possível excluir transação vinculada a uma reserva' 
      });
    }

    db.run('DELETE FROM transactions WHERE id = ?', [id], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erro ao excluir transação' });
      }
      res.json({ message: 'Transação excluída com sucesso' });
    });
  });
});

// Get categories
router.get('/meta/categories', authMiddleware, (req, res) => {
  const categories = {
    income: [
      'Hospedagem',
      'Alimentação',
      'Serviços Extras',
      'Outros'
    ],
    expense: [
      'Salários',
      'Fornecedores',
      'Manutenção',
      'Limpeza',
      'Alimentação',
      'Energia',
      'Água',
      'Internet',
      'Marketing',
      'Impostos',
      'Outros'
    ]
  };
  
  res.json(categories);
});

module.exports = router;