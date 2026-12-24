import { createRoot } from 'react-dom/client';
import { Guard } from '../components/Guard';
import './v2.css';
import { AppV2 } from './AppV2';
createRoot(document.getElementById('root')!).render(<Guard name="SPEEDOMETER Auto"><AppV2 /></Guard>);
