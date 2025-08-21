const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create database connection
const db = new sqlite3.Database(path.join(__dirname, 'pousada.db'), (err) => {
  if (err) {
    console.error('Erro ao conectar ao banco de dados:', err.message);
  } else {
    console.log('✅ Conectado ao banco de dados SQLite');
  }
});

// Enable foreign keys
db.run('PRAGMA foreign_keys = ON');

// Create tables
db.serialize(() => {
  // Users table (for authentication)
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Rooms table
  db.run(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      number TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      price_per_night REAL NOT NULL,
      status TEXT DEFAULT 'available',
      amenities TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Guests table
  db.run(`
    CREATE TABLE IF NOT EXISTS guests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT NOT NULL,
      document TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Reservations table
  db.run(`
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL,
      guest_id INTEGER NOT NULL,
      check_in DATE NOT NULL,
      check_out DATE NOT NULL,
      adults INTEGER DEFAULT 1,
      children INTEGER DEFAULT 0,
      total_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      payment_method TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (room_id) REFERENCES rooms (id),
      FOREIGN KEY (guest_id) REFERENCES guests (id)
    )
  `);

  // Transactions table (for cash control)
  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      reservation_id INTEGER,
      payment_method TEXT,
      date DATE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (reservation_id) REFERENCES reservations (id)
    )
  `);

  // WhatsApp messages log
  db.run(`
    CREATE TABLE IF NOT EXISTS whatsapp_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guest_id INTEGER,
      reservation_id INTEGER,
      phone TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      sent_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (guest_id) REFERENCES guests (id),
      FOREIGN KEY (reservation_id) REFERENCES reservations (id)
    )
  `);

  // PIX payments
  db.run(`
    CREATE TABLE IF NOT EXISTS pix_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id TEXT UNIQUE NOT NULL,
      reservation_id INTEGER,
      amount REAL NOT NULL,
      pix_key TEXT,
      qr_code TEXT,
      status TEXT DEFAULT 'pending',
      paid_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (reservation_id) REFERENCES reservations (id)
    )
  `);

  // Insert sample data
  db.run(`
    INSERT OR IGNORE INTO users (name, email, password, role) 
    VALUES ('Admin', 'admin@pousadafacil.com', '$2a$10$YourHashedPasswordHere', 'admin')
  `);

  // Insert sample rooms
  const sampleRooms = [
    ['101', 'Quarto Standard Solteiro', 'standard', 1, 120.00],
    ['102', 'Quarto Standard Casal', 'standard', 2, 150.00],
    ['201', 'Quarto Superior', 'superior', 2, 200.00],
    ['202', 'Quarto Família', 'family', 4, 280.00],
    ['301', 'Suíte Master', 'suite', 2, 350.00]
  ];

  sampleRooms.forEach(room => {
    db.run(`
      INSERT OR IGNORE INTO rooms (number, name, type, capacity, price_per_night, amenities) 
      VALUES (?, ?, ?, ?, ?, 'Ar condicionado, Wi-Fi, TV, Frigobar')
    `, room);
  });

  console.log('📊 Tabelas do banco de dados criadas/verificadas com sucesso');
});

module.exports = db;