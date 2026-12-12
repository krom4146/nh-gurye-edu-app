import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, createDb } from './helpers.mjs';

const outing = (studentId, name) => ({
    p_student_id: studentId, p_name: name, p_type: '외출', p_destination: '구례읍',
});
const secret = (password, title = '비밀제목', content = '비밀내용') => ({
    p_title: title, p_content: content, p_is_secret: true, p_password: password,
});
const admin = (args = {}) => ({ p_admin_password: ADMIN, ...args });

const addSecret = async (db, password) => {
    await db.rpc('create_suggestion', secret(password));
    return (await db.asOwner('select max(id)::int as id from suggestions'))[0].id;
};
const read = (db, id, password) => db.rpc('read_suggestion', { p_id: id, p_password: password });

const ADMIN_FUNCTIONS = [
    ['admin_list_outings', {}],
    ['admin_return_outing', { p_id: 1 }],
    ['admin_reset_outings', {}],
    ['admin_list_suggestions', {}],
    ['admin_reply_suggestion', { p_id: 1, p_reply: '답변' }],
    ['admin_delete_suggestion', { p_id: 1 }],
    ['admin_reset_suggestions', {}],
];

// 전환 중(잠금 전)과 전환 후(잠금 후) 모두 같은 동작이어야 한다.
for (const lockdown of [false, true]) {
    const label = lockdown ? '[잠금 후]' : '[잠금 전]';
    const check = (name, fn) => test(`${label} ${name}`, async () => {
        const db = await createDb({ lockdown });
        try { await fn(db); } finally { await db.close(); }
    });

    check('같은 사람의 중복 신청은 기존 기록을 돌려준다', async ({ rpc }) => {
        const first = await rpc('request_outing', outing('12', '홍길동'));
        const second = await rpc('request_outing', outing(' 12', '홍 길동 '));
        assert.equal(first.status, 'created');
        assert.equal(second.status, 'already_active');
        assert.equal(second.token, first.token);
    });

    check('교번이 같아도 이름이 다르면 각각 신청된다', async ({ rpc }) => {
        const first = await rpc('request_outing', outing('12', '홍길동'));
        const second = await rpc('request_outing', outing('12', '김농협'));
        assert.equal(second.status, 'created');
        assert.notEqual(second.token, first.token);
        assert.equal(second.outing.name, '김농협');
    });

    check('복귀한 뒤에는 다시 신청할 수 있다', async ({ rpc }) => {
        const first = await rpc('request_outing', outing('12', '홍길동'));
        await rpc('return_outing', { p_token: first.token });
        assert.equal((await rpc('request_outing', outing('12', '홍길동'))).status, 'created');
    });

    check('토큰으로 자기 외출만 조회하고 순번 id는 받지 않는다', async ({ rpc }) => {
        const { token } = await rpc('request_outing', outing('12', '홍길동'));
        const mine = await rpc('get_outing', { p_token: token });
        assert.deepEqual(Object.keys(mine).sort(),
            ['created_at', 'destination', 'name', 'returned_at', 'status', 'student_id', 'type']);
        assert.equal(mine.status, 'active');
        assert.equal(await rpc('get_outing', { p_token: '00000000-0000-4000-8000-000000000000' }), null);
    });

    check('다른 브라우저에서도 교번과 이름으로 진행 중인 외출을 찾아 복귀한다', async ({ rpc }) => {
        const { token } = await rpc('request_outing', outing('12', '홍길동'));
        const found = await rpc('find_outing', { p_student_id: ' 12', p_name: '홍 길동' });
        assert.equal(found.token, token);
        assert.equal(found.outing.status, 'active');
        assert.equal((await rpc('return_outing', { p_token: found.token })).status, 'returned');
    });

    check('외출 찾기는 이름이 다르거나 이미 복귀했거나 빈 값이면 아무것도 주지 않는다', async (db) => {
        const find = (id, name) => db.rpc('find_outing', { p_student_id: id, p_name: name });
        const { token } = await db.rpc('request_outing', outing('12', '홍길동'));
        assert.equal(await find('12', '김농협'), null);
        assert.equal(await find('13', '홍길동'), null);
        assert.equal(await find('12', ''), null);
        assert.equal(await find(null, null), null);
        await db.rpc('return_outing', { p_token: token });
        assert.equal(await find('12', '홍길동'), null);
        assert.equal((await db.asOwner('select count(*)::int as n from stay_requests'))[0].n, 1);
    });

    check('복귀를 두 번 눌러도 첫 복귀 시각이 유지된다', async ({ rpc }) => {
        const { token } = await rpc('request_outing', outing('12', '홍길동'));
        const first = await rpc('return_outing', { p_token: token });
        const second = await rpc('return_outing', { p_token: token });
        assert.equal(first.status, 'returned');
        assert.ok(first.returned_at);
        assert.equal(second.returned_at, first.returned_at);
    });

    check('빈 값이나 잘못된 구분은 신청되지 않는다', async ({ rpc }) => {
        await assert.rejects(rpc('request_outing', outing('12', '  ')), { code: '22023' });
        await assert.rejects(rpc('request_outing', { ...outing('12', '홍길동'), p_type: '기타' }), { code: '22023' });
    });

    check('목록에는 비밀글의 제목, 내용, 비밀번호가 없다', async ({ rpc }) => {
        await rpc('create_suggestion', secret('4821'));
        const list = await rpc('list_suggestions');
        assert.equal(list.length, 1);
        assert.equal(list[0].title, null);
        const raw = JSON.stringify(list);
        for (const leaked of ['비밀제목', '비밀내용', '4821', '$2']) assert.ok(!raw.includes(leaked), leaked);
    });

    check('일반글은 비밀번호 없이 열린다', async (db) => {
        await db.rpc('create_suggestion', { p_title: '제목', p_content: '내용', p_is_secret: false, p_password: null });
        const [item] = await db.rpc('list_suggestions');
        assert.equal(item.title, '제목');
        const result = await read(db, item.id, null);
        assert.equal(result.status, 'ok');
        assert.equal(result.post.content, '내용');
    });

    check('비밀글은 작성자 또는 관리자 비밀번호로만 열린다', async (db) => {
        const id = await addSecret(db, '4821');
        const byAuthor = await read(db, id, '4821');
        assert.equal(byAuthor.status, 'ok');
        assert.equal(byAuthor.post.content, '비밀내용');
        assert.equal((await read(db, id, ADMIN)).status, 'ok');
        for (const wrong of ['0000', '', null]) {
            const denied = await read(db, id, wrong);
            assert.equal(denied.status, 'wrong_password');
            assert.equal(denied.post ?? null, null);
        }
    });

    check('응답에 저장된 비밀번호가 포함되지 않는다', async (db) => {
        const id = await addSecret(db, '4821');
        assert.ok(!('password' in (await read(db, id, '4821')).post));
    });

    check('비밀글 비밀번호는 암호화해 저장한다', async (db) => {
        await addSecret(db, '4821');
        assert.match((await db.asOwner('select password from suggestions'))[0].password, /^\$2/);
    });

    check('비밀번호 없는 비밀글은 작성할 수 없다', async ({ rpc }) => {
        await assert.rejects(rpc('create_suggestion', secret('')), { code: '22023' });
    });

    check('10회 틀리면 잠기고 관리자는 통과한다', async (db) => {
        const id = await addSecret(db, '4821');
        for (let i = 0; i < 10; i++) assert.equal((await read(db, id, '0000')).status, 'wrong_password');
        assert.equal((await read(db, id, '4821')).status, 'locked');
        assert.equal((await read(db, id, ADMIN)).status, 'ok');
        await db.asOwner("update suggestions set locked_until = now() - interval '1 second'");
        assert.equal((await read(db, id, '4821')).status, 'ok');
    });

    check('없는 글은 not_found', async (db) => {
        assert.equal((await read(db, 999, '4821')).status, 'not_found');
    });

    check('관리자 비밀번호 확인', async ({ rpc }) => {
        assert.equal(await rpc('admin_verify', { p_admin_password: ADMIN }), true);
        assert.equal(await rpc('admin_verify', { p_admin_password: 'wrong' }), false);
        assert.equal(await rpc('admin_verify', { p_admin_password: null }), false);
    });

    check('관리자 함수는 틀린 비밀번호를 거부하고 데이터를 바꾸지 않는다', async (db) => {
        await db.rpc('request_outing', outing('12', '홍길동'));
        await addSecret(db, '4821');
        const snapshot = () => db.asOwner(`select (select json_agg(s) from stay_requests s)::text as o,
            (select json_agg(g) from suggestions g)::text as g`);
        const before = await snapshot();
        for (const [name, args] of ADMIN_FUNCTIONS) {
            for (const wrong of ['wrong', '', null]) {
                await assert.rejects(db.rpc(name, { p_admin_password: wrong, ...args }), { code: '28000' }, name);
            }
        }
        assert.deepEqual(await snapshot(), before);
    });

    check('관리자 현황은 복귀하지 않은 기록만 최신순으로 보여준다', async ({ rpc }) => {
        const a = await rpc('request_outing', outing('1', '가'));
        await rpc('request_outing', outing('2', '나'));
        await rpc('request_outing', outing('3', '다'));
        await rpc('return_outing', { p_token: a.token });
        const list = await rpc('admin_list_outings', admin());
        assert.deepEqual(list.map((o) => o.name), ['다', '나']);
        await rpc('admin_return_outing', admin({ p_id: list[0].id }));
        assert.deepEqual((await rpc('admin_list_outings', admin())).map((o) => o.name), ['나']);
        await rpc('admin_reset_outings', admin());
        assert.deepEqual(await rpc('admin_list_outings', admin()), []);
    });

    check('관리자는 비밀글 제목을 보고 답변할 수 있다', async (db) => {
        const id = await addSecret(db, '4821');
        await db.rpc('admin_reply_suggestion', admin({ p_id: id, p_reply: '처리했습니다' }));
        const [item] = await db.rpc('admin_list_suggestions', admin());
        assert.equal(item.title, '비밀제목');
        assert.equal(item.has_reply, true);
        assert.ok(!('password' in item));
        const { post } = await read(db, id, '4821');
        assert.equal(post.admin_reply, '처리했습니다');
        assert.ok(post.admin_reply_created_at);
    });

    check('개별 삭제는 해당 글만, 초기화는 전부 지운다', async (db) => {
        const a = await addSecret(db, '1');
        const b = await addSecret(db, '2');
        await db.rpc('admin_delete_suggestion', admin({ p_id: a }));
        assert.deepEqual((await db.rpc('admin_list_suggestions', admin())).map((p) => p.id), [b]);
        await db.rpc('admin_reset_suggestions', admin());
        assert.deepEqual(await db.rpc('admin_list_suggestions', admin()), []);
    });

    check('기존 비밀글도 원래 비밀번호로 열린다', async () => {
        const db = await createDb({ lockdown, seed: `insert into suggestions (title, content, is_secret, password)
            values ('옛글', '옛내용', true, '4821'), ('옛글2', '옛내용2', true, null);` });
        assert.equal((await read(db, 1, '4821')).status, 'ok');
        assert.equal((await read(db, 1, '0000')).status, 'wrong_password');
        assert.equal((await read(db, 2, '')).status, 'wrong_password');
        assert.equal((await read(db, 2, ADMIN)).status, 'ok');
        await db.close();
    });
}

test('관리자 비밀번호는 12자 이상이어야 하고 교체할 수 있다', async () => {
    const db = await createDb();
    await assert.rejects(db.asOwner("select app_private.set_admin_password('short')"), { code: '22023' });
    await db.asOwner("select app_private.set_admin_password('another-password-1')");
    assert.equal(await db.rpc('admin_verify', { p_admin_password: ADMIN }), false);
    assert.equal(await db.rpc('admin_verify', { p_admin_password: 'another-password-1' }), true);
    await db.close();
});

test('01_functions.sql은 다시 실행해도 안전하다', async () => {
    const db = await createDb();
    const { token } = await db.rpc('request_outing', outing('12', '홍길동'));
    await db.applyFunctions();
    assert.equal((await db.rpc('get_outing', { p_token: token })).name, '홍길동');
    assert.equal(await db.rpc('admin_verify', { p_admin_password: ADMIN }), true);
    await db.close();
});

test('01_functions.sql만 적용한 상태에서는 기존 앱이 계속 동작한다', async () => {
    const db = await createDb();
    await db.asAnon("insert into stay_requests (student_id, name, type, destination, status) values ('1', '가', '외출', '읍', 'active')");
    assert.equal((await db.asAnon('select * from stay_requests')).length, 1);
    await db.close();
});

// ---------------------------------------------------------------- 테이블 잠금
const DIRECT_ACCESS = ['stay_requests', 'suggestions'].flatMap((table) => [
    `select * from ${table}`,
    `insert into ${table} (created_at) values (now())`,
    `update ${table} set created_at = now() where id is not null`,
    `delete from ${table} where id is not null`,
]);

test('잠금 후에는 테이블을 직접 읽거나 쓸 수 없다', async () => {
    const db = await createDb({ lockdown: true });
    for (const sql of DIRECT_ACCESS) await assert.rejects(db.asAnon(sql), { code: '42501' }, sql);
    await db.close();
});

test('비공개 영역은 잠금 전에도 접근할 수 없다', async () => {
    const db = await createDb();
    for (const sql of [
        'select * from app_private.admin_config',
        "select app_private.set_admin_password('attacker-password')",
        'select app_private.suggestion_list(true)',
    ]) await assert.rejects(db.asAnon(sql), { code: '42501' }, sql);
    await db.close();
});

test('잠금 시 기존 정책과 실시간 발행이 제거되고 평문 비밀번호가 암호화된다', async () => {
    const db = await createDb({ lockdown: true, seed: `insert into suggestions (title, content, is_secret, password)
        values ('옛글', '옛내용', true, '4821'), ('일반', '내용', false, null);` });
    assert.deepEqual(await db.asOwner("select policyname from pg_policies where schemaname = 'public'"), []);
    assert.deepEqual(await db.asOwner("select tablename from pg_publication_tables where pubname = 'supabase_realtime'"), []);
    const rows = await db.asOwner('select password from suggestions order by id');
    assert.match(rows[0].password, /^\$2/);
    assert.equal(rows[1].password, null);
    await db.close();
});

test('02_lockdown.sql은 다시 실행해도 안전하다', async () => {
    const db = await createDb({ lockdown: true, seed: "insert into suggestions (title, content, is_secret, password) values ('옛글', '옛내용', true, '4821');" });
    await db.applyLockdown();
    assert.equal((await read(db, 1, '4821')).status, 'ok');
    await db.close();
});

test('관리자 비밀번호를 설정하지 않으면 잠금이 실행되지 않는다', async () => {
    const db = await createDb({ adminPassword: null });
    await assert.rejects(db.applyLockdown(), /관리자 비밀번호/);
    await db.close();
});

test('README 순서대로 새로 설치하면 동작하고 직접 접근은 막힌다', async () => {
    const db = await createDb({ schema: '../suggestions_schema.sql', lockdown: true });
    const { token } = await db.rpc('request_outing', outing('12', '홍길동'));
    assert.equal((await db.rpc('return_outing', { p_token: token })).status, 'returned');
    assert.equal((await read(db, await addSecret(db, '4821'), '4821')).status, 'ok');
    for (const sql of DIRECT_ACCESS) await assert.rejects(db.asAnon(sql), { code: '42501' }, sql);
    await db.close();
});

// 함수를 추가할 때 운영 DB에서 01_functions.sql을 다시 실행하게 된다.
test('잠금 후 01_functions.sql을 다시 실행해도 잠금과 비밀번호가 유지된다', async () => {
    const db = await createDb({ lockdown: true });
    const { token } = await db.rpc('request_outing', outing('12', '홍길동'));
    await db.applyFunctions();
    for (const sql of DIRECT_ACCESS) await assert.rejects(db.asAnon(sql), { code: '42501' }, sql);
    assert.equal(await db.rpc('admin_verify', { p_admin_password: ADMIN }), true);
    assert.equal((await db.rpc('get_outing', { p_token: token })).status, 'active');
    await db.close();
});
