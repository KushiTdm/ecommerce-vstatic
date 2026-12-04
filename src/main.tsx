import { syncCatalog } from './lib/liveStock';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Prix et stock en direct avant le premier affichage (1,5 s au plus, sinon catalogue local).
const render = () => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
};
Promise.race([syncCatalog(), new Promise((r) => setTimeout(r, 1500))]).catch(() => {}).finally(render);
