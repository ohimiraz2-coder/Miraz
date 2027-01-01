import { hydrateRoot } from 'react-dom/client';
import '~/styles/site.css';
import { App } from './page.jsx';

hydrateRoot(document.getElementById('app'), <App />);
