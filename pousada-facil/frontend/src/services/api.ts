import axios, { AxiosError } from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth services
export const authService = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  
  register: async (data: any) => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },
  
  logout: async () => {
    await api.post('/auth/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
  
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  
  updatePassword: async (currentPassword: string, newPassword: string) => {
    const response = await api.put('/auth/updatepassword', { currentPassword, newPassword });
    return response.data;
  },
};

// Booking services
export const bookingService = {
  getAll: async (params?: any) => {
    const response = await api.get('/bookings', { params });
    return response.data;
  },
  
  getById: async (id: string) => {
    const response = await api.get(`/bookings/${id}`);
    return response.data;
  },
  
  getCalendar: async (month: number, year: number) => {
    const response = await api.get('/bookings/calendar', { params: { month, year } });
    return response.data;
  },
  
  create: async (data: any) => {
    const response = await api.post('/bookings', data);
    return response.data;
  },
  
  update: async (id: string, data: any) => {
    const response = await api.put(`/bookings/${id}`, data);
    return response.data;
  },
  
  updateStatus: async (id: string, status: string, reason?: string) => {
    const response = await api.put(`/bookings/${id}/status`, { status, cancellationReason: reason });
    return response.data;
  },
  
  addPayment: async (id: string, data: any) => {
    const response = await api.post(`/bookings/${id}/payment`, data);
    return response.data;
  },
  
  checkAvailability: async (roomId: string, checkIn: string, checkOut: string, bookingId?: string) => {
    const response = await api.get('/bookings/check-availability', {
      params: { roomId, checkIn, checkOut, bookingId }
    });
    return response.data;
  },
  
  delete: async (id: string) => {
    const response = await api.delete(`/bookings/${id}`);
    return response.data;
  },
};

// Room services
export const roomService = {
  getAll: async () => {
    const response = await api.get('/rooms');
    return response.data;
  },
  
  getById: async (id: string) => {
    const response = await api.get(`/rooms/${id}`);
    return response.data;
  },
  
  create: async (data: any) => {
    const response = await api.post('/rooms', data);
    return response.data;
  },
  
  update: async (id: string, data: any) => {
    const response = await api.put(`/rooms/${id}`, data);
    return response.data;
  },
  
  delete: async (id: string) => {
    const response = await api.delete(`/rooms/${id}`);
    return response.data;
  },
};

// Guest services
export const guestService = {
  getAll: async (params?: any) => {
    const response = await api.get('/guests', { params });
    return response.data;
  },
  
  getById: async (id: string) => {
    const response = await api.get(`/guests/${id}`);
    return response.data;
  },
  
  create: async (data: any) => {
    const response = await api.post('/guests', data);
    return response.data;
  },
  
  update: async (id: string, data: any) => {
    const response = await api.put(`/guests/${id}`, data);
    return response.data;
  },
  
  delete: async (id: string) => {
    const response = await api.delete(`/guests/${id}`);
    return response.data;
  },
};

// Cash flow services
export const cashFlowService = {
  getAll: async (params?: any) => {
    const response = await api.get('/cash-flow', { params });
    return response.data;
  },
  
  getBalance: async (startDate?: string, endDate?: string) => {
    const response = await api.get('/cash-flow/balance', { params: { startDate, endDate } });
    return response.data;
  },
  
  getSummary: async (year: number, month: number) => {
    const response = await api.get('/cash-flow/summary', { params: { year, month } });
    return response.data;
  },
  
  create: async (data: any) => {
    const response = await api.post('/cash-flow', data);
    return response.data;
  },
  
  update: async (id: string, data: any) => {
    const response = await api.put(`/cash-flow/${id}`, data);
    return response.data;
  },
  
  delete: async (id: string) => {
    const response = await api.delete(`/cash-flow/${id}`);
    return response.data;
  },
};

// Dashboard services
export const dashboardService = {
  getStats: async () => {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },
  
  getOccupancy: async (days: number = 30) => {
    const response = await api.get('/dashboard/occupancy', { params: { days } });
    return response.data;
  },
  
  getRevenue: async (months: number = 6) => {
    const response = await api.get('/dashboard/revenue', { params: { months } });
    return response.data;
  },
};

// Payment services
export const paymentService = {
  generatePix: async (amount: number, description: string, bookingId?: string) => {
    const response = await api.post('/payments/pix/generate', { amount, description, bookingId });
    return response.data;
  },
};

// WhatsApp services
export const whatsappService = {
  sendMessage: async (phone: string, message: string) => {
    const response = await api.post('/whatsapp/send', { phone, message });
    return response.data;
  },
  
  sendBookingConfirmation: async (data: any) => {
    const response = await api.post('/whatsapp/booking-confirmation', data);
    return response.data;
  },
  
  sendPaymentReminder: async (data: any) => {
    const response = await api.post('/whatsapp/payment-reminder', data);
    return response.data;
  },
};

export default api;