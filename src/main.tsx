import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './gaya.css';
import { bacaAksesibilitas, terapkanAksesibilitas } from './aksesibilitas';
import { mulaiTerjemah } from './bahasa';

terapkanAksesibilitas(bacaAksesibilitas());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
mulaiTerjemah();

// Aplikasi bisa dipasang (PWA) dan tetap terbuka tanpa internet. Hanya di build produksi.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL });
  });
}
