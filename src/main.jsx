import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import App from './App.jsx';
import { LenisProvider } from './context/LenisProvider.jsx';
import './styles/tokens.css';
import './styles/global.css';
import './styles/liquid-glass.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <LenisProvider>
        <App />
      </LenisProvider>
    </MotionConfig>
  </StrictMode>,
);
