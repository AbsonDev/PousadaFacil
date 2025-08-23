import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  LinearProgress,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Hotel,
  People,
  AttachMoney,
  CalendarToday,
  CheckCircle,
  Schedule,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../services/api';
import Loading from '../components/common/Loading';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const Dashboard: React.FC = () => {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardService.getStats,
  });

  const { data: occupancyData } = useQuery({
    queryKey: ['dashboard-occupancy'],
    queryFn: () => dashboardService.getOccupancy(30),
  });

  const { data: revenueData } = useQuery({
    queryKey: ['dashboard-revenue'],
    queryFn: () => dashboardService.getRevenue(6),
  });

  if (statsLoading) {
    return <Loading />;
  }

  const statsCards = [
    {
      title: 'Taxa de Ocupação',
      value: `${stats?.data?.occupancyRate || 0}%`,
      subtitle: `${stats?.data?.occupiedRooms || 0} de ${stats?.data?.totalRooms || 0} quartos`,
      icon: <Hotel />,
      color: '#4caf50',
      trend: 'up',
    },
    {
      title: 'Check-ins Hoje',
      value: stats?.data?.todayCheckIns || 0,
      subtitle: 'Chegadas previstas',
      icon: <People />,
      color: '#2196f3',
    },
    {
      title: 'Check-outs Hoje',
      value: stats?.data?.todayCheckOuts || 0,
      subtitle: 'Saídas previstas',
      icon: <People />,
      color: '#ff9800',
    },
    {
      title: 'Receita Mensal',
      value: `R$ ${(stats?.data?.monthlyRevenue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      subtitle: 'Mês atual',
      icon: <AttachMoney />,
      color: '#9c27b0',
      trend: 'up',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        Dashboard
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Bem-vindo ao Pousada Fácil! Aqui está um resumo do seu negócio.
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mt: 1 }}>
        {statsCards.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              sx={{
                position: 'relative',
                overflow: 'visible',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  transition: 'transform 0.3s',
                },
              }}
            >
              <CardContent>
                <Box
                  sx={{
                    position: 'absolute',
                    top: -20,
                    left: 20,
                    width: 60,
                    height: 60,
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: `linear-gradient(135deg, ${stat.color} 0%, ${stat.color}dd 100%)`,
                    color: 'white',
                    boxShadow: 3,
                  }}
                >
                  {stat.icon}
                </Box>
                <Box sx={{ ml: 10 }}>
                  <Typography color="text.secondary" gutterBottom variant="body2">
                    {stat.title}
                  </Typography>
                  <Typography variant="h5" component="div" fontWeight="bold">
                    {stat.value}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {stat.subtitle}
                  </Typography>
                  {stat.trend && (
                    <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                      {stat.trend === 'up' ? (
                        <TrendingUp sx={{ fontSize: 16, color: 'success.main', mr: 0.5 }} />
                      ) : (
                        <TrendingDown sx={{ fontSize: 16, color: 'error.main', mr: 0.5 }} />
                      )}
                      <Typography variant="caption" color={stat.trend === 'up' ? 'success.main' : 'error.main'}>
                        12% vs mês anterior
                      </Typography>
                    </Box>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Taxa de Ocupação - Últimos 30 dias
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={occupancyData?.data || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="rate" stroke="#8884d8" name="Taxa (%)" />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Reservas Recentes
            </Typography>
            <List>
              {stats?.data?.recentBookings?.slice(0, 5).map((booking: any) => (
                <ListItem key={booking._id} sx={{ px: 0 }}>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                      {booking.guest?.name?.charAt(0)}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={booking.guest?.name}
                    secondary={`Quarto ${booking.room?.number} - ${new Date(booking.checkIn).toLocaleDateString('pt-BR')}`}
                  />
                  <Chip
                    label={booking.status === 'confirmed' ? 'Confirmado' : booking.status}
                    color={booking.status === 'confirmed' ? 'success' : 'default'}
                    size="small"
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Revenue Chart */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Receita vs Despesas - Últimos 6 meses
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueData?.data || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="monthName" />
                <YAxis />
                <Tooltip formatter={(value: any) => `R$ ${value.toLocaleString('pt-BR')}`} />
                <Legend />
                <Bar dataKey="income" fill="#4caf50" name="Receita" />
                <Bar dataKey="expense" fill="#f44336" name="Despesas" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;