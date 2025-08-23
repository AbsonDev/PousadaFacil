const express = require('express');
const router = express.Router();
const Guest = require('../models/Guest');
const { protect } = require('../middleware/auth');

// @route   GET /api/guests
// @desc    Get all guests
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    
    const skip = (page - 1) * limit;
    const guests = await Guest.find(query).sort('-createdAt').limit(limit * 1).skip(skip);
    const total = await Guest.countDocuments(query);
    
    res.json({
      success: true,
      data: guests,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar hóspedes', error: error.message });
  }
});

// @route   GET /api/guests/:id
// @desc    Get single guest
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const guest = await Guest.findById(req.params.id);
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Hóspede não encontrado' });
    }
    res.json({ success: true, data: guest });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar hóspede', error: error.message });
  }
});

// @route   POST /api/guests
// @desc    Create guest
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const guest = await Guest.create(req.body);
    res.status(201).json({ success: true, data: guest });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao criar hóspede', error: error.message });
  }
});

// @route   PUT /api/guests/:id
// @desc    Update guest
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const guest = await Guest.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Hóspede não encontrado' });
    }
    res.json({ success: true, data: guest });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao atualizar hóspede', error: error.message });
  }
});

// @route   DELETE /api/guests/:id
// @desc    Delete guest
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const guest = await Guest.findByIdAndDelete(req.params.id);
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Hóspede não encontrado' });
    }
    res.json({ success: true, message: 'Hóspede removido com sucesso' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao remover hóspede', error: error.message });
  }
});

module.exports = router;