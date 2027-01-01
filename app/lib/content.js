import content from '../../content/content.json';

export default content;
export const { person, projects, certificates } = content;

const byId = new Map(certificates.map(c => [c.id, c]));
export const certificate = id => byId.get(id);

export const conferences = content.records.find(r => r.id === 'conferences').items;
/** Journal papers first, then the thesis. */
export const papers = projects.filter(p => p.paper).sort((a, b) => Number(a.paper.kind !== 'Journal paper') - Number(b.paper.kind !== 'Journal paper'));

export function project(slug) {
  const i = projects.findIndex(p => p.slug === slug);
  return i < 0 ? null : { ...projects[i], next: projects[(i + 1) % projects.length] };
}
