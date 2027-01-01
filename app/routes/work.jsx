import { data } from 'react-router';
import { project } from '~/lib/content.js';
import { tags } from '~/lib/seo.js';
import { ProjectPage } from '~/sections/project.jsx';

export function loader({ params }) {
  if (!project(params.slug)) throw data('Not found', { status: 404 });
  return null;
}
export const meta = ({ params, matches }) => {
  const p = project(params.slug);
  if (!p) return [{ title: 'Not found' }];
  return tags({ title: p.title, description: p.summary, type: 'article', path: `/work/${p.slug}`, image: `/og/${p.slug}.jpg`, origin: matches.find(m => m?.id === 'root')?.loaderData?.origin });
};
export default function WorkPage({ params }) { return <ProjectPage key={params.slug} slug={params.slug} />; }
