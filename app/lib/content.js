import content from '../../content/content.json';

export default content;
export const { person, projects, certificates } = content;

const byId = new Map(certificates.map(c => [c.id, c]));
export const certificate = id => byId.get(id);

export function project(slug) {
  const i = projects.findIndex(p => p.slug === slug);
  return i < 0 ? null : { ...projects[i], next: projects[(i + 1) % projects.length] };
}
