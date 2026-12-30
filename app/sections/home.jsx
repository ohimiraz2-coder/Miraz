import { About } from './about.jsx';
import { CrossGame } from './cross.jsx';
import { Contact, Reviews } from './forms.jsx';
import { Hero } from './hero.jsx';
import { Awards, Certificates, Photos, Record } from './record.jsx';
import { Work } from './work.jsx';

export function HomePage() {
  return <><Hero /><Work /><CrossGame /><Awards /><About /><Record /><Certificates /><Photos /><Reviews /><Contact /></>;
}
