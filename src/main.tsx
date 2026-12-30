import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from './App.tsx';
import './index.css';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { PricesProvider } from './context/PricesContext.tsx';
import { StoreProvider } from './context/StoreContext.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <PricesProvider>
            <StoreProvider>
              <App />
            </StoreProvider>
          </PricesProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  </StrictMode>
);
