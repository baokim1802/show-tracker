// Starts the API on Supabase. The logic is in handler.js.
import { createDb } from './db.js';
import { createHandler } from './handler.js';
import { createOmdb } from './omdb.js';
import { createTmdb } from './tmdb.js';

/** The secret key from the project's current keys, or the older service_role key when there are none. */
function secretKey(): string {
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
  const key = keys.default ?? Object.values(keys)[0] ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw new Error('No Supabase secret key is available to this function.');
  return key;
}

const tmdbToken = Deno.env.get('TMDB_API_TOKEN');
const omdbKey = Deno.env.get('OMDB_API_KEY');

Deno.serve(createHandler({
  db: createDb({ url: Deno.env.get('SUPABASE_URL')!, secretKey: secretKey(), fetchUrl: fetch }),
  tmdb: tmdbToken ? createTmdb({ token: tmdbToken, fetchUrl: fetch }) : null,
  omdb: omdbKey ? createOmdb({ key: omdbKey, fetchUrl: fetch }) : null,
}));
