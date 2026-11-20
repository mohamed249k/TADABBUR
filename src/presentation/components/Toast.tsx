import React from 'react';
import { CheckIcon, InfoIcon } from './Icons';

export interface ToastProps {
  message: string;
  type?: 'success' | 'info';
  onClose?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success' }) => {
  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div className="toast">
        {type === 'success' ? <CheckIcon size={18} /> : <InfoIcon size={18} />}
        <span>{message}</span>
      </div>
    </div>
  );
};
