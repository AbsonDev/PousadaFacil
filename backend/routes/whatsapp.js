const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Send WhatsApp message (opens WhatsApp Web with pre-filled message)
router.post('/send', authMiddleware, (req, res) => {
  const { phone, message, guest_id, reservation_id, type } = req.body;

  if (!phone || !message) {
    return res.status(400).json({ error: 'Telefone e mensagem são obrigatórios' });
  }

  // Format phone number for WhatsApp (remove special characters)
  const formattedPhone = phone.replace(/\D/g, '');
  
  // Add country code if not present (assuming Brazil)
  const whatsappNumber = formattedPhone.startsWith('55') ? formattedPhone : `55${formattedPhone}`;
  
  // Create WhatsApp Web URL
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  // Log the message
  db.run(
    `INSERT INTO whatsapp_messages (guest_id, reservation_id, phone, message, type, status, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [guest_id, reservation_id, phone, message, type || 'manual', 'sent', new Date().toISOString()],
    function(err) {
      if (err) {
        console.error('Erro ao registrar mensagem:', err);
      }
    }
  );

  res.json({ 
    success: true, 
    whatsapp_url: whatsappUrl,
    message: 'Link do WhatsApp gerado com sucesso'
  });
});

// Get message templates
router.get('/templates', authMiddleware, (req, res) => {
  const templates = {
    confirmation: {
      name: 'Confirmação de Reserva',
      message: `Olá {guest_name}! 🏨\n\nSua reserva foi confirmada!\n\n📅 Check-in: {check_in}\n📅 Check-out: {check_out}\n🛏️ Quarto: {room_name}\n💰 Valor Total: R$ {total_amount}\n\nQualquer dúvida, estamos à disposição!\n\nAtenciosamente,\nPousada Fácil`
    },
    reminder: {
      name: 'Lembrete de Check-in',
      message: `Olá {guest_name}! 👋\n\nLembramos que seu check-in está marcado para amanhã, {check_in}.\n\n🛏️ Quarto: {room_name}\n⏰ Horário de check-in: A partir das 14h\n\nEstamos ansiosos para recebê-lo!\n\nPousada Fácil`
    },
    checkin: {
      name: 'Boas-vindas',
      message: `Olá {guest_name}! 🎉\n\nSeja muito bem-vindo(a) à Pousada Fácil!\n\n📶 Wi-Fi: PousadaFacil\n🔐 Senha: bemvindo2024\n☕ Café da manhã: 7h às 10h\n📞 Recepção: Ramal 9\n\nDesejamos uma excelente estadia!`
    },
    checkout: {
      name: 'Check-out',
      message: `Olá {guest_name}!\n\nObrigado por se hospedar conosco! 🙏\n\nEsperamos que tenha tido uma ótima experiência.\n\n⭐ Avalie nossa pousada: [link]\n\nVolte sempre!\n\nPousada Fácil`
    },
    payment: {
      name: 'Solicitação de Pagamento',
      message: `Olá {guest_name}!\n\n💳 Segue os dados para pagamento da sua reserva:\n\n💰 Valor: R$ {amount}\n\n📱 PIX: pousadafacil@email.com\n\nApós o pagamento, por favor nos envie o comprovante.\n\nObrigado!`
    }
  };

  res.json(templates);
});

// Send bulk messages (for marketing or announcements)
router.post('/bulk', authMiddleware, async (req, res) => {
  const { message, guest_ids } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Mensagem é obrigatória' });
  }

  let query = 'SELECT id, name, phone FROM guests';
  const params = [];

  if (guest_ids && guest_ids.length > 0) {
    query += ` WHERE id IN (${guest_ids.map(() => '?').join(',')})`;
    params.push(...guest_ids);
  }

  db.all(query, params, (err, guests) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar hóspedes' });
    }

    const results = [];
    
    guests.forEach(guest => {
      if (guest.phone) {
        const personalizedMessage = message.replace('{guest_name}', guest.name);
        const formattedPhone = guest.phone.replace(/\D/g, '');
        const whatsappNumber = formattedPhone.startsWith('55') ? formattedPhone : `55${formattedPhone}`;
        const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(personalizedMessage)}`;
        
        results.push({
          guest_id: guest.id,
          guest_name: guest.name,
          phone: guest.phone,
          whatsapp_url: whatsappUrl
        });

        // Log the message
        db.run(
          `INSERT INTO whatsapp_messages (guest_id, phone, message, type, status)
           VALUES (?, ?, ?, ?, ?)`,
          [guest.id, guest.phone, personalizedMessage, 'bulk', 'pending']
        );
      }
    });

    res.json({
      success: true,
      total: results.length,
      messages: results
    });
  });
});

// Get message history
router.get('/history', authMiddleware, (req, res) => {
  const { guest_id, reservation_id, limit = 50 } = req.query;
  
  let query = `
    SELECT wm.*, g.name as guest_name
    FROM whatsapp_messages wm
    LEFT JOIN guests g ON wm.guest_id = g.id
    WHERE 1=1
  `;
  const params = [];

  if (guest_id) {
    query += ' AND wm.guest_id = ?';
    params.push(guest_id);
  }

  if (reservation_id) {
    query += ' AND wm.reservation_id = ?';
    params.push(reservation_id);
  }

  query += ' ORDER BY wm.created_at DESC LIMIT ?';
  params.push(limit);

  db.all(query, params, (err, messages) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar histórico de mensagens' });
    }
    res.json(messages);
  });
});

module.exports = router;