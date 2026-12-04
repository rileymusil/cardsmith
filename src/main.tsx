import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/silkscreen/400.css';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Debug hook for automated playtesting: open the game with ?debug to expose the store.
if (location.search.includes('debug')) {
  import('./store/gameStore').then(({ useGame }) => { (window as unknown as { __cs: unknown }).__cs = useGame; });
}
