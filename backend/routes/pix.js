const express = require('express');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Generate PIX payment
router.post('/generate', authMiddleware, async (req, res) => {
  const { amount, reservation_id, description } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Valor inválido' });
  }

  try {
    // Generate unique transaction ID
    const transactionId = uuidv4();
    
    // PIX configuration (simplified for MVP)
    const pixKey = process.env.PIX_KEY || 'pousadafacil@email.com';
    const merchantName = process.env.PIX_MERCHANT_NAME || 'Pousada Fácil';
    const merchantCity = process.env.PIX_MERCHANT_CITY || 'Recife';
    
    // Create PIX payload (simplified version)
    // In production, use a proper PIX library like pix-utils
    const pixPayload = {
      pixKey,
      merchantName,
      merchantCity,
      transactionId,
      amount: amount.toFixed(2),
      description: description || `Pagamento Pousada Fácil #${transactionId.slice(0, 8)}`
    };

    // Generate PIX code (simplified - in production use proper EMV format)
    const pixCode = `00020126580014BR.GOV.BCB.PIX0136${pixKey}52040000530398654${amount.toFixed(2).padStart(10, '0')}5802BR5913${merchantName.substring(0, 13)}6006${merchantCity.substring(0, 6)}62${transactionId.length.toString().padStart(2, '0')}05${transactionId.slice(0, 25)}6304`;

    // Generate QR Code
    const qrCodeDataUrl = await QRCode.toDataURL(pixCode, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Save PIX payment record
    db.run(
      `INSERT INTO pix_payments (transaction_id, reservation_id, amount, pix_key, qr_code, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [transactionId, reservation_id, amount, pixKey, pixCode, 'pending'],
      function(err) {
        if (err) {
          console.error('Erro ao salvar pagamento PIX:', err);
        }
      }
    );

    res.json({
      success: true,
      transaction_id: transactionId,
      pix_key: pixKey,
      pix_code: pixCode,
      qr_code: qrCodeDataUrl,
      amount: amount,
      merchant_name: merchantName,
      description: pixPayload.description
    });
  } catch (error) {
    console.error('Erro ao gerar PIX:', error);
    res.status(500).json({ error: 'Erro ao gerar código PIX' });
  }
});

// Check PIX payment status (mock for MVP)
router.get('/status/:transactionId', authMiddleware, (req, res) => {
  const { transactionId } = req.params;

  db.get(
    'SELECT * FROM pix_payments WHERE transaction_id = ?',
    [transactionId],
    (err, payment) => {
      if (err) {
        return res.status(500).json({ error: 'Erro ao verificar status' });
      }
      if (!payment) {
        return res.status(404).json({ error: 'Pagamento não encontrado' });
      }

      // In production, integrate with bank API to check real status
      // For MVP, allow manual confirmation
      res.json({
        transaction_id: payment.transaction_id,
        amount: payment.amount,
        status: payment.status,
        created_at: payment.created_at,
        paid_at: payment.paid_at
      });
    }
  );
});

// Confirm PIX payment (manual confirmation for MVP)
router.post('/confirm/:transactionId', authMiddleware, (req, res) => {
  const { transactionId } = req.params;

  db.get(
    'SELECT * FROM pix_payments WHERE transaction_id = ?',
    [transactionId],
    (err, payment) => {
      if (err) {
        return res.status(500).json({ error: 'Erro ao confirmar pagamento' });
      }
      if (!payment) {
        return res.status(404).json({ error: 'Pagamento não encontrado' });
      }
      if (payment.status === 'paid') {
        return res.status(400).json({ error: 'Pagamento já confirmado' });
      }

      const now = new Date().toISOString();

      // Update payment status
      db.run(
        'UPDATE pix_payments SET status = ?, paid_at = ? WHERE transaction_id = ?',
        ['paid', now, transactionId],
        function(updateErr) {
          if (updateErr) {
            return res.status(500).json({ error: 'Erro ao atualizar status' });
          }

          // If linked to a reservation, update reservation payment
          if (payment.reservation_id) {
            db.run(
              'UPDATE reservations SET paid_amount = paid_amount + ? WHERE id = ?',
              [payment.amount, payment.reservation_id],
              (resErr) => {
                if (resErr) {
                  console.error('Erro ao atualizar reserva:', resErr);
                }
              }
            );

            // Create transaction record
            db.run(
              `INSERT INTO transactions (type, category, description, amount, reservation_id, payment_method, date)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                'income',
                'Hospedagem',
                `Pagamento PIX - Transação ${transactionId.slice(0, 8)}`,
                payment.amount,
                payment.reservation_id,
                'pix',
                new Date().toISOString().split('T')[0]
              ]
            );
          }

          res.json({
            success: true,
            message: 'Pagamento confirmado com sucesso',
            transaction_id: transactionId,
            amount: payment.amount,
            paid_at: now
          });
        }
      );
    }
  );
});

// Get PIX payment history
router.get('/history', authMiddleware, (req, res) => {
  const { reservation_id, status, limit = 50 } = req.query;
  
  let query = 'SELECT * FROM pix_payments WHERE 1=1';
  const params = [];

  if (reservation_id) {
    query += ' AND reservation_id = ?';
    params.push(reservation_id);
  }

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  query += ' ORDER BY created_at DESC LIMIT ?';
  params.push(limit);

  db.all(query, params, (err, payments) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao buscar histórico de pagamentos' });
    }
    res.json(payments);
  });
});

// Get PIX configuration
router.get('/config', authMiddleware, (req, res) => {
  res.json({
    pix_key: process.env.PIX_KEY || 'pousadafacil@email.com',
    merchant_name: process.env.PIX_MERCHANT_NAME || 'Pousada Fácil',
    merchant_city: process.env.PIX_MERCHANT_CITY || 'Recife',
    instructions: 'Para pagamento via PIX, use a chave acima ou escaneie o QR Code gerado.'
  });
});

module.exports = router;