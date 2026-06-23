import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import 'leaflet/dist/leaflet.css';
import { initializeAnalytics } from './lib/analytics';

const savedThemeMode = localStorage.getItem('laf-theme-mode');
document.documentElement.dataset.theme = savedThemeMode === 'night' ? 'night' : 'day';
initializeAnalytics();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
