import { data } from 'react-router';
import { themeCookie } from '~/server/session.js';

export async function action({ request }) {
  const theme = (await request.formData()).get('theme') === 'dark' ? 'dark' : 'light';
  return data({ theme }, { headers: { 'Set-Cookie': await themeCookie.serialize(theme) } });
}
