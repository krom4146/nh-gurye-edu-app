import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

export const ADMIN = 'test-admin-password';

const sqlFile = (path) => readFile(new URL(path, import.meta.url), 'utf8');

// seed: 01_functions.sql 적용 전에 실행할 SQL (기존 운영 데이터 재현용)
export const createDb = async ({ lockdown = false, seed = '', adminPassword = ADMIN, schema = './baseline.sql' } = {}) => {
    const pg = new PGlite({ extensions: { pgcrypto } });
    if (schema !== './baseline.sql') await pg.exec('create role anon nologin; create role authenticated nologin;');
    await pg.exec(await sqlFile(schema));
    if (seed) await pg.exec(seed);

    const applyFunctions = async () => pg.exec(await sqlFile('../db/01_functions.sql'));
    const applyLockdown = async () => pg.exec(await sqlFile('../db/02_lockdown.sql'));
    const asOwner = async (sql, params) => (await pg.query(sql, params)).rows;

    // 앱과 같은 권한(anon)으로 실행
    const asAnon = async (sql, params) => pg.transaction(async (tx) => {
        await tx.exec('set local role anon');
        return (await tx.query(sql, params)).rows;
    });
    const rpc = async (name, args = {}) => {
        const keys = Object.keys(args);
        const list = keys.map((key, i) => `${key} => $${i + 1}`).join(', ');
        const rows = await asAnon(`select public.${name}(${list}) as result`, keys.map((key) => args[key]));
        return rows[0].result;
    };

    await applyFunctions();
    if (adminPassword) await asOwner('select app_private.set_admin_password($1)', [adminPassword]);
    if (lockdown) await applyLockdown();
    return { rpc, asAnon, asOwner, applyFunctions, applyLockdown, close: () => pg.close() };
};
