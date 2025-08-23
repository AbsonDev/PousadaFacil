const express = require('express');
const router = express.Router();
const axios = require('axios');
const { protect } = require('../middleware/auth');

// WhatsApp service helper
const sendWhatsAppMessage = async (phone, message) => {
  try {
    // This is a placeholder - integrate with Evolution API or similar
    const response = await axios.post(`${process.env.WHATSAPP_API_URL}/message/sendText/${process.env.WHATSAPP_INSTANCE}`, {
      number: phone,
      text: message
    }, {
      headers: {
        'apikey': process.env.WHATSAPP_API_KEY
      }
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send error:', error);
    throw error;
  }
};

// @route   POST /api/whatsapp/send
// @desc    Send WhatsApp message
// @access  Private
router.post('/send', protect, async (req, res) => {
  try {
    const { phone, message } = req.body;
    
    if (!phone || !message) {
      return res.status(400).json({
        success: false,
        message: 'Telefone e mensagem são obrigatórios'
      });
    }
    
    // Format phone number for Brazil
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.length === 10 || formattedPhone.length === 11) {
      formattedPhone = '55' + formattedPhone;
    }
    
    // Send message
    const result = await sendWhatsAppMessage(formattedPhone, message);
    
    res.json({
      success: true,
      message: 'Mensagem enviada com sucesso',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao enviar mensagem',
      error: error.message
    });
  }
});

// @route   POST /api/whatsapp/booking-confirmation
// @desc    Send booking confirmation via WhatsApp
// @access  Private
router.post('/booking-confirmation', protect, async (req, res) => {
  try {
    const { bookingId, guestPhone, guestName, checkIn, checkOut, roomNumber, totalAmount } = req.body;
    
    const message = `
🏨 *Confirmação de Reserva - ${req.user.pousadaName}*

Olá ${guestName}! Sua reserva foi confirmada com sucesso.

📋 *Detalhes da Reserva:*
• Código: ${bookingId}
• Check-in: ${new Date(checkIn).toLocaleDateString('pt-BR')}
• Check-out: ${new Date(checkOut).toLocaleDateString('pt-BR')}
• Quarto: ${roomNumber}
• Valor Total: R$ ${totalAmount.toFixed(2)}

📱 Para qualquer dúvida, entre em contato conosco.

Agradecemos sua preferência!
    `.trim();
    
    let formattedPhone = guestPhone.replace(/\D/g, '');
    if (formattedPhone.length === 10 || formattedPhone.length === 11) {
      formattedPhone = '55' + formattedPhone;
    }
    
    const result = await sendWhatsAppMessage(formattedPhone, message);
    
    res.json({
      success: true,
      message: 'Confirmação enviada com sucesso',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao enviar confirmação',
      error: error.message
    });
  }
});

// @route   POST /api/whatsapp/payment-reminder
// @desc    Send payment reminder via WhatsApp
// @access  Private
router.post('/payment-reminder', protect, async (req, res) => {
  try {
    const { guestPhone, guestName, amount, pixKey } = req.body;
    
    const message = `
💰 *Lembrete de Pagamento - ${req.user.pousadaName}*

Olá ${guestName}!

Identificamos um pagamento pendente no valor de R$ ${amount.toFixed(2)}.

📱 *PIX para pagamento:*
Chave: ${pixKey}

Após o pagamento, envie o comprovante por aqui mesmo.

Obrigado!
    `.trim();
    
    let formattedPhone = guestPhone.replace(/\D/g, '');
    if (formattedPhone.length === 10 || formattedPhone.length === 11) {
      formattedPhone = '55' + formattedPhone;
    }
    
    const result = await sendWhatsAppMessage(formattedPhone, message);
    
    res.json({
      success: true,
      message: 'Lembrete enviado com sucesso',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao enviar lembrete',
      error: error.message
    });
  }
});

module.exports = router;