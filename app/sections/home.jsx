import { About } from './about.jsx';
import { Awards, Photos } from './awards.jsx';
import { Contact, Reviews } from './forms.jsx';
import { Game } from './game.jsx';
import { Hero } from './hero.jsx';
import { Work } from './work.jsx';

export function HomePage() {
  return <><Hero /><Work /><Game /><Awards /><Photos /><About /><Reviews /><Contact /></>;
}
