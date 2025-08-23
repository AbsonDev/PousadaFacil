const express = require('express');
const router = express.Router();
const CashFlow = require('../models/CashFlow');
const { protect } = require('../middleware/auth');

// @route   GET /api/cash-flow
// @desc    Get cash flow entries
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { startDate, endDate, type, category, isPaid } = req.query;
    const query = {};
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    if (type) query.type = type;
    if (category) query.category = category;
    if (isPaid !== undefined) query.isPaid = isPaid === 'true';
    
    const entries = await CashFlow.find(query)
      .populate('createdBy', 'name')
      .populate('reference.booking', 'bookingCode')
      .populate('reference.guest', 'name')
      .sort('-date');
    
    res.json({ success: true, data: entries });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar fluxo de caixa', error: error.message });
  }
});

// @route   GET /api/cash-flow/balance
// @desc    Get balance
// @access  Private
router.get('/balance', protect, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const balance = await CashFlow.getBalance(
      startDate ? new Date(startDate) : null,
      endDate ? new Date(endDate) : null
    );
    res.json({ success: true, data: balance });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao calcular balanço', error: error.message });
  }
});

// @route   GET /api/cash-flow/summary
// @desc    Get monthly summary
// @access  Private
router.get('/summary', protect, async (req, res) => {
  try {
    const { year, month } = req.query;
    const summary = await CashFlow.getMonthlySummary(parseInt(year), parseInt(month));
    res.json({ success: true, data: summary });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar resumo', error: error.message });
  }
});

// @route   POST /api/cash-flow
// @desc    Create cash flow entry
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    req.body.createdBy = req.user.id;
    const entry = await CashFlow.create(req.body);
    res.status(201).json({ success: true, data: entry });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao criar entrada', error: error.message });
  }
});

// @route   PUT /api/cash-flow/:id
// @desc    Update cash flow entry
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    req.body.modifiedBy = req.user.id;
    const entry = await CashFlow.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Entrada não encontrada' });
    }
    res.json({ success: true, data: entry });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao atualizar entrada', error: error.message });
  }
});

// @route   DELETE /api/cash-flow/:id
// @desc    Delete cash flow entry
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const entry = await CashFlow.findByIdAndDelete(req.params.id);
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Entrada não encontrada' });
    }
    res.json({ success: true, message: 'Entrada removida com sucesso' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao remover entrada', error: error.message });
  }
});

module.exports = router;