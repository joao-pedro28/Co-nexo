import React, { useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import { useApp } from '../context/AppContext';

export const Toast: React.FC = () => {
  const { alertaGlobal, setAlertaGlobal, theme } = useApp();

  useEffect(() => {
    if (!alertaGlobal) return;

    const cleanMessage = alertaGlobal
      .replace(/[\u2600-\u27BF]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    const lower = cleanMessage.toLowerCase();
    const isError =
      lower.includes('bloqueio') ||
      lower.includes('erro') ||
      lower.includes('limite excedido') ||
      lower.includes('desligado') ||
      lower.includes('conflito');
    const isWarning =
      lower.includes('alerta') ||
      lower.includes('falta registrada') ||
      lower.includes('atenção');

    if (isError) {
      toast.error(cleanMessage);
    } else if (isWarning) {
      toast.warning(cleanMessage);
    } else {
      toast.success(cleanMessage);
    }

    setAlertaGlobal(null);
  }, [alertaGlobal, setAlertaGlobal]);

  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          borderRadius: '8px',
          fontSize: '13px',
          fontFamily: 'var(--font-sans)',
        },
      }}
    />
  );
};
