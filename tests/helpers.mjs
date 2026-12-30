import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

export const USER_A = '00000000-0000-4000-8000-00000000000a'
export const USER_B = '00000000-0000-4000-8000-00000000000b'

/** In-memory Postgres with stand-ins for the parts Supabase provides, plus setup.sql. */
export async function createTestDb() {
  const db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(`
    CREATE ROLE anon NOLOGIN;
    CREATE ROLE authenticated NOLOGIN;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated;
    INSERT INTO auth.users VALUES ('${USER_A}'), ('${USER_B}');
  `)
  await db.exec(
    fs.readFileSync(new URL('../supabase/setup.sql', import.meta.url), 'utf8'),
  )
  return db
}

/** Run queries the way the Supabase API does: one transaction, as that signed-in user. */
export function asUser(db, authId, fn, role = 'authenticated') {
  return db.transaction(async (tx) => {
    await tx.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [authId ?? ''])
    await tx.exec(`SET LOCAL ROLE ${role}`)
    return fn(tx)
  })
}

export async function rpc(db, authId, name, payload) {
  return asUser(db, authId, async (tx) => {
    const { rows } = await tx.query(`SELECT public.${name}($1::jsonb) AS result`, [
      JSON.stringify(payload),
    ])
    return rows[0].result
  })
}
