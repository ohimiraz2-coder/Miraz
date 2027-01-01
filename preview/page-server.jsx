import { renderToString } from 'react-dom/server';
import { App } from './page.jsx';

export const html = () => renderToString(<App />);
