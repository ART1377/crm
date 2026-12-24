'use client';

import { Toaster } from 'react-hot-toast';

export function ToastProvider() {
  return (
    <Toaster
      position="top-center"
      reverseOrder={false}
      gutter={10}
      containerStyle={{ top: 20, left: 16, right: 16, zIndex: 12000 }}
      toastOptions={{
        duration: 3600,
        ariaProps: { role: 'status', 'aria-live': 'polite' },
        style: {
          direction: 'rtl',
          textAlign: 'right',
          fontFamily: "'IRANSansXFaNum', sans-serif",
          fontSize: '13px',
          lineHeight: 1.85,
          maxWidth: 'min(92vw, 460px)',
          borderRadius: '16px',
          padding: '12px 16px',
          background: '#ffffff',
          color: '#172033',
          border: '1px solid #e4e9f0',
          boxShadow: '0 18px 42px -20px rgb(15 23 42 / 30%)',
        },
        success: {
          duration: 3200,
          iconTheme: { primary: '#059669', secondary: '#ffffff' },
          style: { borderColor: '#a7f3d0' },
        },
        error: {
          duration: 6000,
          iconTheme: { primary: '#e11d48', secondary: '#ffffff' },
          style: { borderColor: '#fecdd3' },
        },
        loading: {
          iconTheme: { primary: '#0369a1', secondary: '#e0f2fe' },
        },
      }}
    />
  );
}
