import { tags } from '~/lib/seo.js';
import { person } from '~/lib/content.js';
import { CvPage } from '~/sections/cv.jsx';

export const meta = ({ matches }) => tags({ title: 'CV', description: `The full record of ${person.name}: education, papers, conferences, awards, experience, training and certificates.`, path: '/cv', origin: matches.find(m => m?.id === 'root')?.loaderData?.origin });
export default function Cv() { return <CvPage />; }
