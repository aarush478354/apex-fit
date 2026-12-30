import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// ask the browser not to clear saved data when space runs low
void navigator.storage?.persist?.();
