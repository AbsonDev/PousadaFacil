const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/users
// @desc    Get all users
// @access  Private - Admin
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar usuários', error: error.message });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user
// @access  Private - Admin
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    delete req.body.password; // Prevent password update through this route
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuário não encontrado' });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao atualizar usuário', error: error.message });
  }
});

module.exports = router;