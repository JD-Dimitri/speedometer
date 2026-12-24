import { createRoot } from 'react-dom/client';
import { Guard } from '../components/Guard';
import './v3.css';
import { AppV3 } from './AppV3';
createRoot(document.getElementById('root')!).render(<Guard name="SPEEDOMETER Vol"><AppV3 /></Guard>);
