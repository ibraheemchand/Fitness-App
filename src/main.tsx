import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme/index.css';
import { App } from './app/App';
import { startNative } from './app/native';

startNative();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
