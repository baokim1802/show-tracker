// Runs the whole app on this computer with a local database: nothing is sent to your Supabase project.
// The Movie Database and the Open Movie Database are replaced by sample answers with drawn posters. Everything is gone when you stop it.
//   npm run dev
import { PORT, build, serve } from '../scripts/build.js';
import { createDb } from '../supabase/functions/show-api/db.js';
import { createHandler } from '../supabase/functions/show-api/handler.js';
import { PEOPLE, PUBLISHABLE_KEY, SECRET_KEY, startSupabase } from './local-supabase.js';
import { createSampleOmdb } from './sample-omdb.js';
import { createSampleTmdb } from './sample-tmdb.js';

const supa = await startSupabase();
supa.setHandler(createHandler({ db: createDb({ url: supa.url, secretKey: SECRET_KEY, fetchUrl: fetch }), tmdb: createSampleTmdb(), omdb: createSampleOmdb() }));
build({ url: supa.url, publishableKey: PUBLISHABLE_KEY });
await serve();
console.log(`🎬 http://localhost:${PORT}   sign in with ${PEOPLE[0].email} / ${PEOPLE[0].password}`);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { supa.stop(); process.exit(); });
