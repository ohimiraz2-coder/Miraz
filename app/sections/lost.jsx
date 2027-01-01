import { Go } from '~/lib/platform.jsx';

export function Lost() {
  return (
    <div className="wrap lost">
      <h1>This page does not exist</h1>
      <p className="lede">The address may have changed. Everything can be reached from the home page.</p>
      <div className="actions"><Go to="/" className="button">Go to the home page</Go><Go to="/cv" className="button plain">See my CV</Go></div>
    </div>
  );
}
