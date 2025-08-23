const express = require('express');
const router = express.Router();
const Room = require('../models/Room');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/rooms
// @desc    Get all rooms
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const rooms = await Room.find({ isActive: true }).sort('number');
    res.json({ success: true, data: rooms });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar quartos', error: error.message });
  }
});

// @route   POST /api/rooms
// @desc    Create room
// @access  Private - Admin
router.post('/', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const room = await Room.create(req.body);
    res.status(201).json({ success: true, data: room });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao criar quarto', error: error.message });
  }
});

// @route   PUT /api/rooms/:id
// @desc    Update room
// @access  Private - Admin
router.put('/:id', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!room) {
      return res.status(404).json({ success: false, message: 'Quarto não encontrado' });
    }
    res.json({ success: true, data: room });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao atualizar quarto', error: error.message });
  }
});

// @route   DELETE /api/rooms/:id
// @desc    Delete room (soft delete)
// @access  Private - Admin
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!room) {
      return res.status(404).json({ success: false, message: 'Quarto não encontrado' });
    }
    res.json({ success: true, message: 'Quarto desativado com sucesso' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao desativar quarto', error: error.message });
  }
});

module.exports = router;