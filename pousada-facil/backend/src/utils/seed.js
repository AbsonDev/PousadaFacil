require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Room = require('../models/Room');
const Guest = require('../models/Guest');

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/pousada-facil');
    console.log('✅ Conectado ao MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Room.deleteMany({});
    await Guest.deleteMany({});
    console.log('🗑️ Dados existentes removidos');

    // Create admin user
    const adminUser = await User.create({
      name: 'Administrador',
      email: 'admin@pousadafacil.com',
      password: 'admin123',
      phone: '11999999999',
      role: 'admin',
      pousadaName: 'Pousada Exemplo',
      pousadaAddress: {
        street: 'Rua da Praia',
        number: '123',
        neighborhood: 'Centro',
        city: 'Florianópolis',
        state: 'SC',
        zipCode: '88000-000'
      },
      pixKey: '11999999999'
    });
    console.log('👤 Usuário admin criado - Email: admin@pousadafacil.com | Senha: admin123');

    // Create sample rooms
    const rooms = [
      {
        number: '101',
        name: 'Suíte Standard',
        type: 'double',
        capacity: { adults: 2, children: 1 },
        price: { daily: 250, weekend: 350, holiday: 450 },
        amenities: ['Ar condicionado', 'TV', 'Frigobar', 'Wi-Fi', 'Banheiro privativo'],
        description: 'Suíte confortável com vista para o jardim',
        status: 'available'
      },
      {
        number: '102',
        name: 'Suíte Luxo',
        type: 'suite',
        capacity: { adults: 2, children: 2 },
        price: { daily: 450, weekend: 550, holiday: 650 },
        amenities: ['Ar condicionado', 'TV Smart', 'Frigobar', 'Wi-Fi', 'Banheiro privativo', 'Varanda', 'Hidromassagem'],
        description: 'Suíte luxuosa com vista para o mar',
        status: 'available'
      },
      {
        number: '103',
        name: 'Quarto Triplo',
        type: 'triple',
        capacity: { adults: 3, children: 1 },
        price: { daily: 350, weekend: 450, holiday: 550 },
        amenities: ['Ar condicionado', 'TV', 'Frigobar', 'Wi-Fi', 'Banheiro privativo'],
        description: 'Quarto espaçoso ideal para famílias',
        status: 'available'
      },
      {
        number: '201',
        name: 'Suíte Master',
        type: 'suite',
        capacity: { adults: 2, children: 2 },
        price: { daily: 650, weekend: 750, holiday: 950 },
        amenities: ['Ar condicionado', 'TV Smart 55"', 'Frigobar Premium', 'Wi-Fi', 'Banheiro privativo', 'Varanda panorâmica', 'Jacuzzi', 'Sala de estar'],
        description: 'Nossa melhor suíte com vista panorâmica para o mar',
        status: 'available'
      },
      {
        number: '202',
        name: 'Quarto Econômico',
        type: 'single',
        capacity: { adults: 1, children: 0 },
        price: { daily: 150, weekend: 200, holiday: 250 },
        amenities: ['Ventilador', 'TV', 'Wi-Fi', 'Banheiro privativo'],
        description: 'Opção econômica para viajantes solo',
        status: 'available'
      }
    ];

    await Room.insertMany(rooms);
    console.log('🏨 5 quartos criados');

    // Create sample guests
    const guests = [
      {
        name: 'João Silva',
        email: 'joao.silva@email.com',
        phone: '11987654321',
        whatsapp: '11987654321',
        document: { type: 'cpf', number: '12345678901' },
        address: {
          street: 'Rua das Flores',
          number: '456',
          city: 'São Paulo',
          state: 'SP',
          zipCode: '01000-000'
        }
      },
      {
        name: 'Maria Santos',
        email: 'maria.santos@email.com',
        phone: '21987654321',
        whatsapp: '21987654321',
        document: { type: 'cpf', number: '98765432101' },
        address: {
          street: 'Av. Atlântica',
          number: '789',
          city: 'Rio de Janeiro',
          state: 'RJ',
          zipCode: '20000-000'
        },
        isVip: true
      },
      {
        name: 'Pedro Oliveira',
        email: 'pedro.oliveira@email.com',
        phone: '31987654321',
        whatsapp: '31987654321',
        document: { type: 'cpf', number: '45678912301' },
        address: {
          street: 'Rua da Liberdade',
          number: '321',
          city: 'Belo Horizonte',
          state: 'MG',
          zipCode: '30000-000'
        }
      }
    ];

    await Guest.insertMany(guests);
    console.log('👥 3 hóspedes criados');

    console.log('\n✨ Seed concluído com sucesso!');
    console.log('\n📝 Credenciais de acesso:');
    console.log('   Email: admin@pousadafacil.com');
    console.log('   Senha: admin123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao executar seed:', error);
    process.exit(1);
  }
};

seedData();