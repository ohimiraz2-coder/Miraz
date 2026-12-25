// The pages do not know where they run. The server version and the preview
// each supply their own links, form delivery and theme switch here.
import { createContext, useContext } from 'react';

export const Platform = createContext(null);
export const usePlatform = () => useContext(Platform);

export function Go({ to, ...rest }) {
  const { Link } = usePlatform();
  return <Link to={to} {...rest} />;
}
