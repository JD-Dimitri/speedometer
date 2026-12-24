import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Guard } from './components/Guard';
import { EMBEDDED } from './services/device';
import './style.css';
createRoot(document.getElementById('root')!).render(<Guard name="SPEEDOMETER"><App /></Guard>);
if (import.meta.env.PROD && import.meta.env.MODE !== 'standalone' && 'serviceWorker' in navigator && !EMBEDDED) navigator.serviceWorker.register('./sw.js').catch(() => {});
