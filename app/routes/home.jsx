import { person } from '~/lib/content.js';
import { personData, tags } from '~/lib/seo.js';
import { HomePage } from '~/sections/home.jsx';
import { receive } from '~/server/receive.js';

const origin = matches => matches.find(m => m?.id === 'root')?.loaderData?.origin ?? '';
export const meta = ({ matches }) => [...tags({ description: person.description, origin: origin(matches) }), personData(origin(matches))];
export const action = ({ request }) => receive(request);
export default function Home() { return <HomePage />; }
