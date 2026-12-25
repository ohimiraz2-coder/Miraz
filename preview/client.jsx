import { hydrateRoot } from 'react-dom/client';
import { App } from './app.jsx';
import '~/styles/site.css';

hydrateRoot(document.getElementById('app'), <App />);
