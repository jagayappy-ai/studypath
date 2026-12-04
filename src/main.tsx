import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import './index.css';
import './i18n';
import App from './App';

// An email link that landed on another page (for example the site root)
// is handled by the page that opens email links.
{
  const { pathname, search, hash } = window.location;
  const params = new URLSearchParams(search);
  if (params.has('token_hash') && pathname !== '/auth/callback' && pathname !== '/reset-password') {
    const target = params.get('type') === 'recovery' ? '/reset-password' : '/auth/callback';
    window.history.replaceState(null, '', target + search + hash);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
