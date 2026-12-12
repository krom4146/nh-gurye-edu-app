// 화면 확인용 로컬 가짜 Supabase. 운영 DB에 접속하지 않습니다.
//   npm run mock   → http://127.0.0.1:54321
//   관리자 비밀번호: helpers.mjs의 ADMIN 값
import { createServer } from 'node:http';
import { createDb } from './helpers.mjs';

const db = await createDb({ lockdown: true });
const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

createServer(async (req, res) => {
    const send = (status, body) => {
        res.writeHead(status, { ...cors, 'Content-Type': 'application/json' });
        res.end(JSON.stringify(body));
    };
    if (req.method === 'OPTIONS') return send(200, {});
    const name = req.url.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
    if (req.method !== 'POST' || !name) return send(401, { code: '42501', message: `blocked: ${req.method} ${req.url}` });
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
        send(200, await db.rpc(name, JSON.parse(body || '{}')));
    } catch (error) {
        send(error.code === '28000' ? 403 : 400, { code: error.code, message: error.message });
    }
}).listen(54321, '127.0.0.1', () => console.log('mock supabase: http://127.0.0.1:54321'));
