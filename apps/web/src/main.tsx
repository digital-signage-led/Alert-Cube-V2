import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import './shared/styles.css';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

// Restore deep link after GitHub Pages 404.html bounce.
const spa = sessionStorage.getItem('acv2.spa');
if (spa) {
  sessionStorage.removeItem('acv2.spa');
  const base = basename || '';
  if (spa.startsWith(base + '/') || spa === base) {
    history.replaceState(null, '', spa);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
