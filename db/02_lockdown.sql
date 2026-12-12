-- =====================================================================
-- 2단계: 테이블 직접 접근을 막습니다. 이때부터 노출이 실제로 차단됩니다.
-- 반드시 아래를 확인한 뒤 실행하세요. 실행 후에는 옛 버전 앱이 동작하지 않습니다.
--   1) db/01_functions.sql 실행과 관리자 비밀번호 설정 완료
--   2) 새 버전 앱 배포 완료, 외출 신청·복귀·관리자 로그인·비밀글 확인 완료
-- 다시 실행해도 안전합니다.
-- =====================================================================
begin;

do $$
begin
    if not exists (select 1 from app_private.admin_config) then
        raise exception '관리자 비밀번호가 설정되지 않았습니다. app_private.set_admin_password를 먼저 실행하세요.';
    end if;
end $$;

-- 옛 앱으로 작성된 비밀글의 평문 비밀번호를 암호화합니다. 작성자는 같은 비밀번호를 계속 씁니다.
update public.suggestions
set password = extensions.crypt(password, extensions.gen_salt('bf', 10))
where coalesce(password, '') <> '' and not app_private.is_hash(password);

-- 기존의 "누구나 접근" 정책을 모두 삭제합니다.
do $$
declare p record;
begin
    for p in
        select tablename, policyname from pg_policies
        where schemaname = 'public' and tablename in ('stay_requests', 'suggestions')
    loop
        execute format('drop policy %I on public.%I', p.policyname, p.tablename);
    end loop;
end $$;

alter table public.stay_requests enable row level security;
alter table public.suggestions enable row level security;
revoke all on table public.stay_requests, public.suggestions from public, anon, authenticated;

-- 실시간 알림에서 제외합니다.
do $$
declare t record;
begin
    for t in
        select c.relname from pg_publication_rel r
        join pg_publication p on p.oid = r.prpubid
        join pg_class c on c.oid = r.prrelid
        where p.pubname = 'supabase_realtime'
          and c.relnamespace = 'public'::regnamespace
          and c.relname in ('stay_requests', 'suggestions')
    loop
        execute format('alter publication supabase_realtime drop table public.%I', t.relname);
    end loop;
end $$;

notify pgrst, 'reload schema';

commit;
