import { usernameClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: window.location.origin,
  basePath: '/api/v1/auth',
  plugins: [usernameClient()],
});

/** On ne collecte pas d'e-mail : Better Auth en exige un, on en dérive un technique. */
export function technicalEmail(username: string) {
  return `${username.toLowerCase()}@utilisateurs.learn.invalid`;
}
