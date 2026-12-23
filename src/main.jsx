import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// Parent-only page for checking pronunciation. Not linked from the game.
const VoiceTest = lazy(() => import('./pages/VoiceTest.jsx'));
const isVoiceTest = window.location.pathname.replace(/\/+$/, '') === '/voice-test';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isVoiceTest ? (
      <Suspense fallback={null}>
        <VoiceTest />
      </Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>
);
