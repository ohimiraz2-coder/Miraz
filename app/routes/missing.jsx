import { data } from 'react-router';
import { Lost } from '~/sections/lost.jsx';

export const loader = () => data(null, { status: 404 });
export const meta = () => [{ title: 'Page not found | Miraz Ibn Amin' }, { name: 'robots', content: 'noindex' }];
export default Lost;
