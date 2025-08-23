const express = require('express');
const router = express.Router();
const qrcode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const { protect } = require('../middleware/auth');

// @route   POST /api/payments/pix/generate
// @desc    Generate PIX payment
// @access  Private
router.post('/pix/generate', protect, async (req, res) => {
  try {
    const { amount, description, bookingId } = req.body;
    
    // Generate PIX payload (simplified example)
    const pixKey = process.env.PIX_KEY || req.user.pixKey || '11999999999';
    const txId = uuidv4().replace(/-/g, '').substring(0, 25);
    
    // This is a simplified PIX payload - in production, use proper PIX API
    const pixPayload = {
      pixKey,
      amount,
      txId,
      description: description || 'Pagamento Pousada',
      merchantName: req.user.pousadaName || 'Pousada',
      merchantCity: 'Brasil'
    };
    
    // Generate QR Code
    const qrCodeData = `00020126580014BR.GOV.BCB.PIX0136${pixKey}52040000530398654${amount.toFixed(2).padStart(10, '0')}5802BR`;
    const qrCodeImage = await qrcode.toDataURL(qrCodeData);
    
    res.json({
      success: true,
      data: {
        txId,
        pixKey,
        amount,
        qrCode: qrCodeImage,
        pixCopyPaste: qrCodeData,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao gerar PIX', error: error.message });
  }
});

// @route   POST /api/payments/webhook
// @desc    Webhook for payment confirmations
// @access  Public (with validation)
router.post('/webhook', async (req, res) => {
  try {
    // Validate webhook signature here
    const { txId, status, amount } = req.body;
    
    // Process payment confirmation
    // Update booking payment status, create cash flow entry, etc.
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro no webhook', error: error.message });
  }
});

module.exports = router;