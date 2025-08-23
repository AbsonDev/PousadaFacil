# 🏨 Pousada Fácil - Sistema de Gestão para Pousadas

Sistema completo de gestão para pequenas pousadas e hotéis, focado na simplicidade e facilidade de uso para o pequeno empreendedor brasileiro.

## 🚀 Funcionalidades Principais

- **📅 Calendário Visual de Reservas**: Visualize todas as reservas de forma intuitiva
- **💳 Integração com PIX**: Receba pagamentos facilmente via PIX
- **📱 Integração com WhatsApp**: Envie confirmações e lembretes automaticamente
- **💰 Controle de Caixa**: Gerencie entradas e saídas de forma simples
- **📊 Dashboard Completo**: Acompanhe métricas importantes do seu negócio
- **👥 Gestão de Hóspedes**: Mantenha um cadastro completo dos seus clientes
- **🏠 Gestão de Quartos**: Controle disponibilidade e preços
- **📈 Relatórios**: Análises detalhadas do seu negócio

## 🛠️ Tecnologias Utilizadas

### Backend
- **Node.js** com Express.js
- **MongoDB** para banco de dados
- **JWT** para autenticação
- **Mongoose** para modelagem de dados

### Frontend
- **React** com TypeScript
- **Material-UI** para interface moderna
- **React Query** para gerenciamento de estado
- **Recharts** para gráficos
- **React Big Calendar** para calendário

## 📦 Instalação e Configuração

### Pré-requisitos
- Node.js 16+ instalado
- MongoDB instalado e rodando
- NPM ou Yarn

### Backend

1. Entre na pasta do backend:
```bash
cd backend
```

2. Instale as dependências:
```bash
npm install
```

3. Configure as variáveis de ambiente:
- Copie o arquivo `.env` e ajuste as configurações
- Configure a URL do MongoDB
- Configure as chaves de API do WhatsApp e PIX

4. Inicie o servidor:
```bash
npm run dev
```

O backend estará rodando em `http://localhost:5000`

### Frontend

1. Entre na pasta do frontend:
```bash
cd frontend
```

2. Instale as dependências:
```bash
npm install
```

3. Configure a URL da API (se necessário):
- Edite o arquivo `src/services/api.ts`
- Ajuste a variável `API_URL`

4. Inicie o aplicativo:
```bash
npm start
```

O frontend estará rodando em `http://localhost:3000`

## 🔐 Primeiro Acesso

1. Acesse `http://localhost:3000/register`
2. Crie sua conta de administrador
3. Faça login com suas credenciais

## 📱 Integrações

### WhatsApp
Para integrar com WhatsApp, você precisará:
1. Configurar uma instância do Evolution API ou similar
2. Adicionar as credenciais no arquivo `.env`

### PIX
Para pagamentos via PIX:
1. Configure uma conta no Mercado Pago ou outro provedor
2. Adicione as credenciais no arquivo `.env`

## 🎯 Diferenciais

- **100% em Português**: Interface e suporte totalmente em português
- **Foco na Simplicidade**: Desenvolvido pensando no pequeno empreendedor
- **Mobile-First**: Interface responsiva que funciona perfeitamente em celulares
- **Integração Nativa**: PIX e WhatsApp integrados nativamente

## 📊 Estrutura do Projeto

```
pousada-facil/
├── backend/
│   ├── src/
│   │   ├── models/       # Modelos do banco de dados
│   │   ├── routes/       # Rotas da API
│   │   ├── middleware/   # Middlewares
│   │   └── utils/        # Utilitários
│   └── server.js         # Servidor principal
├── frontend/
│   ├── src/
│   │   ├── components/   # Componentes React
│   │   ├── pages/        # Páginas da aplicação
│   │   ├── services/     # Serviços de API
│   │   ├── contexts/     # Contextos React
│   │   └── App.tsx       # Componente principal
│   └── public/
└── README.md
```

## 🤝 Suporte

Para suporte e dúvidas:
- Email: suporte@pousadafacil.com.br
- WhatsApp: (11) 99999-9999

## 📄 Licença

Este projeto está sob licença proprietária. Todos os direitos reservados.

---

Desenvolvido com ❤️ para facilitar a gestão de pousadas no Brasil 🇧🇷