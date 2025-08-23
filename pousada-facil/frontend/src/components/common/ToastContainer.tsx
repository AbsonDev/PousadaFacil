import React from 'react';
import { Snackbar, Alert, AlertProps } from '@mui/material';
import { create } from 'zustand';

interface Toast {
  id: string;
  message: string;
  severity: AlertProps['severity'];
  duration?: number;
}

interface ToastStore {
  toasts: Toast[];
  addToast: (message: string, severity?: AlertProps['severity'], duration?: number) => void;
  removeToast: (id: string) => void;
}

export const useToast = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (message, severity = 'info', duration = 5000) => {
    const id = Date.now().toString();
    set((state) => ({
      toasts: [...state.toasts, { id, message, severity, duration }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, duration);
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToast();

  return (
    <>
      {toasts.map((toast, index) => (
        <Snackbar
          key={toast.id}
          open={true}
          autoHideDuration={toast.duration}
          onClose={() => removeToast(toast.id)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          sx={{ mt: index * 7 }}
        >
          <Alert
            onClose={() => removeToast(toast.id)}
            severity={toast.severity}
            sx={{ width: '100%' }}
            elevation={6}
            variant="filled"
          >
            {toast.message}
          </Alert>
        </Snackbar>
      ))}
    </>
  );
};

// Helper functions for easy usage
export const toast = {
  success: (message: string) => useToast.getState().addToast(message, 'success'),
  error: (message: string) => useToast.getState().addToast(message, 'error'),
  warning: (message: string) => useToast.getState().addToast(message, 'warning'),
  info: (message: string) => useToast.getState().addToast(message, 'info'),
};