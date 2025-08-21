# 🏨 Pousada Fácil - Sistema de Gestão para Pequenas Pousadas

## 📋 Sobre o Projeto

**Pousada Fácil** é um sistema de gestão (PMS - Property Management System) ultra-simplificado e acessível, desenvolvido especialmente para donos de pequenas pousadas e hotéis no litoral do Nordeste brasileiro.

### 🎯 Problema Resolvido

Muitos proprietários de pequenas pousadas ainda gerenciam suas reservas usando planilhas, cadernos ou múltiplas plataformas, causando:
- ❌ Erros de agendamento
- ❌ Perda de tempo
- ❌ Dificuldade no controle financeiro
- ❌ Falta de integração com ferramentas locais

### ✨ Nossa Solução

Um sistema focado na **simplicidade** e **facilidade de uso**, com:
- ✅ Interface intuitiva em português
- ✅ Integração nativa com WhatsApp
- ✅ Pagamentos via PIX
- ✅ Controle de caixa simplificado
- ✅ Calendário visual de reservas

## 🚀 Funcionalidades Principais

### 📅 Gestão de Reservas
- Calendário visual interativo
- Check-in e check-out simplificados
- Controle de status das reservas
- Histórico completo de hospedagens

### 🛏️ Gestão de Quartos
- Cadastro e controle de quartos
- Visualização de disponibilidade
- Definição de preços e capacidade
- Status em tempo real

### 👥 Gestão de Hóspedes
- Cadastro completo de hóspedes
- Histórico de estadias
- Integração com WhatsApp para comunicação

### 💰 Controle Financeiro
- Registro de receitas e despesas
- Relatórios financeiros
- Integração com PIX para pagamentos
- Dashboard com métricas importantes

### 📱 Integrações
- **WhatsApp**: Envio de confirmações e lembretes
- **PIX**: Geração de QR Code para pagamentos
- **Notificações**: Alertas de check-ins e check-outs

## 🛠️ Tecnologias Utilizadas

### Backend
- **Node.js** com Express
- **SQLite** (banco de dados leve e simples)
- **JWT** para autenticação
- **QR Code** para PIX

### Frontend
- **React** 18
- **Tailwind CSS** para estilização
- **React Router** para navegação
- **Recharts** para gráficos
- **React Big Calendar** para calendário
- **Lucide React** para ícones

## 📦 Instalação e Configuração

### Pré-requisitos
- Node.js 14+ instalado
- NPM ou Yarn

### Passo a Passo

1. **Clone o repositório**
```bash
cd /workspace/pousada-facil
```

2. **Instale as dependências do Backend**
```bash
cd backend
npm install
```

3. **Instale as dependências do Frontend**
```bash
cd ../frontend
npm install
```

4. **Inicie o Backend**
```bash
cd ../backend
npm start
```
O servidor estará rodando em `http://localhost:5000`

5. **Inicie o Frontend** (em outro terminal)
```bash
cd ../frontend
npm start
```
A aplicação estará disponível em `http://localhost:3000`

## 🔐 Credenciais de Acesso (Demo)

Para acessar o sistema use:
- **Email**: admin@pousadafacil.com
- **Senha**: admin123

## 📱 Como Usar

### 1. Primeiro Acesso
- Faça login com as credenciais de demo
- Acesse as Configurações para personalizar os dados da pousada

### 2. Cadastro de Quartos
- Vá em "Quartos" > "Novo Quarto"
- Defina número, nome, tipo, capacidade e preço

### 3. Cadastro de Hóspedes
- Vá em "Hóspedes" > "Novo Hóspede"
- Preencha os dados do hóspede

### 4. Criar Reserva
- Clique em "Nova Reserva" no menu lateral
- Selecione hóspede (ou cadastre um novo)
- Escolha o quarto e as datas
- Defina valores e forma de pagamento

### 5. Gestão Diária
- Use o Dashboard para visão geral
- Calendário para visualizar ocupação
- Controle de Caixa para finanças

## 🎯 Diferenciais

1. **100% em Português**: Interface e suporte totalmente em português brasileiro
2. **Simplicidade**: Foco em ser fácil de usar, sem complicações
3. **Integração Local**: WhatsApp e PIX nativos
4. **Sem Mensalidades Altas**: Modelo acessível para pequenos negócios
5. **Offline First**: Funciona mesmo com internet instável

## 📊 Métricas do Dashboard

- Taxa de Ocupação
- Receita Mensal
- Check-ins e Check-outs do dia
- Gráficos de receitas vs despesas
- Atividades recentes

## 🤝 Suporte

Para suporte e dúvidas:
- Email: suporte@pousadafacil.com
- WhatsApp: (81) 99999-9999

## 📈 Roadmap Futuro

- [ ] App mobile para gestão remota
- [ ] Integração com Booking.com
- [ ] Relatórios avançados em PDF
- [ ] Backup automático na nuvem
- [ ] Multi-pousadas (gerenciar várias unidades)
- [ ] Sistema de avaliações de hóspedes

## 📄 Licença

Este é um MVP (Minimum Viable Product) desenvolvido para demonstração.

---

Desenvolvido com ❤️ para simplificar a gestão de pequenas pousadas no Brasil 🇧🇷