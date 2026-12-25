import { data } from 'react-router';
import { Go } from '~/lib/platform.jsx';

export const loader = () => data(null, { status: 404 });
export const meta = () => [{ title: 'Page not found | Miraz Ibn Amin' }, { name: 'robots', content: 'noindex' }];
export default function Missing() {
  return (
    <div className="wrap lost">
      <h1>This page does not exist</h1>
      <p className="lede">The address may have changed.</p>
      <p><Go to="/" className="button">Go to the home page</Go></p>
    </div>
  );
}
