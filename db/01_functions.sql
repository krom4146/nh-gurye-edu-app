-- =====================================================================
-- 1단계: 비밀번호 확인과 데이터 접근을 DB 함수로 옮깁니다.
-- Supabase SQL Editor에서 전체를 붙여 넣고 실행합니다. 다시 실행해도 안전하며,
-- 이 단계만으로는 기존 앱의 동작이 바뀌지 않습니다.
--
-- 실행 후 관리자 비밀번호(12자 이상)를 설정하세요. 파일이나 채팅에 남기지 마세요.
--   select app_private.set_admin_password('새 비밀번호');
-- SQL Editor는 실행한 쿼리를 자동 저장하므로, 설정 후 그 쿼리를 삭제하세요.
-- =====================================================================
begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 비공개 영역: 앱(anon)에서는 접근할 수 없습니다.
-- ---------------------------------------------------------------------
create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;

create table if not exists app_private.admin_config (
    singleton boolean primary key default true check (singleton),
    password_hash text not null
);

create or replace function app_private.set_admin_password(p_password text)
returns void language plpgsql security definer set search_path = '' as $$
begin
    if length(coalesce(p_password, '')) < 12 then
        raise exception '관리자 비밀번호는 12자 이상이어야 합니다.' using errcode = '22023';
    end if;
    insert into app_private.admin_config (singleton, password_hash)
    values (true, extensions.crypt(p_password, extensions.gen_salt('bf', 10)))
    on conflict (singleton) do update set password_hash = excluded.password_hash;
end $$;

create or replace function app_private.is_admin(p_password text)
returns boolean language sql stable security definer set search_path = '' as $$
    select coalesce(
        (select c.password_hash = extensions.crypt(p_password, c.password_hash)
         from app_private.admin_config c),
        false);
$$;

create or replace function app_private.require_admin(p_password text)
returns void language plpgsql security definer set search_path = '' as $$
begin
    if not app_private.is_admin(p_password) then
        raise exception 'unauthorized' using errcode = '28000';
    end if;
end $$;

create or replace function app_private.is_hash(p_value text)
returns boolean language sql immutable set search_path = '' as $$
    select coalesce(p_value ~ '^\$2[abxy]\$\d{2}\$.{53}$', false);
$$;

-- 이름과 교번 비교용: 공백을 모두 제거합니다. ("홍 길동 " = "홍길동")
create or replace function app_private.compact(p_value text)
returns text language sql immutable set search_path = '' as $$
    select regexp_replace(coalesce(p_value, ''), '\s', '', 'g');
$$;

-- ---------------------------------------------------------------------
-- 컬럼 추가
-- ---------------------------------------------------------------------
-- 교육생 화면은 짐작하기 쉬운 순번 id 대신 이 토큰으로 자기 기록만 조회합니다.
alter table public.stay_requests
    add column if not exists access_token uuid not null default gen_random_uuid();
create unique index if not exists stay_requests_access_token_key
    on public.stay_requests (access_token);

alter table public.suggestions
    add column if not exists failed_attempts int not null default 0,
    add column if not exists locked_until timestamptz;

-- ---------------------------------------------------------------------
-- 외출/외박 (교육생)
-- ---------------------------------------------------------------------
create or replace function app_private.outing_view(r public.stay_requests)
returns json language sql stable set search_path = '' as $$
    select json_build_object(
        'student_id', r.student_id, 'name', r.name, 'type', r.type,
        'destination', r.destination, 'status', r.status,
        'created_at', r.created_at, 'returned_at', r.returned_at);
$$;

-- 교번과 이름이 모두 같은 사람의 진행 중인 외출 (없으면 null)
create or replace function app_private.active_outing(p_student_id text, p_name text)
returns public.stay_requests language sql stable set search_path = '' as $$
    select s from public.stay_requests s
    where s.status = 'active'
      and app_private.compact(p_student_id) <> '' and app_private.compact(p_name) <> ''
      and app_private.compact(s.student_id) = app_private.compact(p_student_id)
      and app_private.compact(s.name) = app_private.compact(p_name)
    order by s.created_at desc, s.id desc
    limit 1;
$$;

create or replace function public.request_outing(
    p_student_id text, p_name text, p_type text, p_destination text)
returns json language plpgsql security definer set search_path = '' as $$
declare
    v_row public.stay_requests;
    v_key_id text := app_private.compact(p_student_id);
    v_key_name text := app_private.compact(p_name);
begin
    if v_key_id = '' or v_key_name = '' or app_private.compact(p_destination) = '' then
        raise exception '모든 항목을 입력해주세요.' using errcode = '22023';
    end if;
    if p_type is null or p_type not in ('외출', '외박') then
        raise exception '구분은 외출 또는 외박이어야 합니다.' using errcode = '22023';
    end if;

    -- 같은 사람이 동시에 신청해도 한 건만 저장되도록 순서대로 처리합니다.
    perform pg_advisory_xact_lock(hashtext(v_key_id || ':' || v_key_name));

    v_row := app_private.active_outing(p_student_id, p_name);

    if v_row.id is not null then
        return json_build_object('status', 'already_active',
            'token', v_row.access_token, 'outing', app_private.outing_view(v_row));
    end if;

    insert into public.stay_requests (student_id, name, type, destination, status)
    values (trim(p_student_id), trim(p_name), p_type, trim(p_destination), 'active')
    returning * into v_row;

    return json_build_object('status', 'created',
        'token', v_row.access_token, 'outing', app_private.outing_view(v_row));
end $$;

-- 신청한 곳과 다른 브라우저(QR, 설치한 앱 등)에서 복귀할 때 자기 기록을 찾습니다.
create or replace function public.find_outing(p_student_id text, p_name text)
returns json language sql stable security definer set search_path = '' as $$
    select json_build_object('token', o.access_token, 'outing', app_private.outing_view(o))
    from app_private.active_outing(p_student_id, p_name) o
    where o.id is not null;
$$;

create or replace function public.get_outing(p_token uuid)
returns json language sql stable security definer set search_path = '' as $$
    select app_private.outing_view(s) from public.stay_requests s where s.access_token = p_token;
$$;

create or replace function public.return_outing(p_token uuid)
returns json language plpgsql security definer set search_path = '' as $$
begin
    update public.stay_requests
    set status = 'returned', returned_at = now()
    where access_token = p_token and status = 'active';
    return public.get_outing(p_token);
end $$;

-- ---------------------------------------------------------------------
-- 건의사항 (교육생)
-- ---------------------------------------------------------------------
create or replace function app_private.suggestion_list(p_show_secret boolean)
returns json language sql stable set search_path = '' as $$
    select coalesce(json_agg(json_build_object(
        'id', s.id,
        'title', case when s.is_secret and not p_show_secret then null else s.title end,
        'is_secret', coalesce(s.is_secret, false),
        'created_at', s.created_at,
        'has_reply', coalesce(s.admin_reply, '') <> ''
    ) order by s.created_at desc, s.id desc), '[]'::json)
    from public.suggestions s;
$$;

create or replace function public.list_suggestions()
returns json language sql stable security definer set search_path = '' as $$
    select app_private.suggestion_list(false);
$$;

create or replace function public.create_suggestion(
    p_title text, p_content text, p_is_secret boolean, p_password text)
returns json language plpgsql security definer set search_path = '' as $$
begin
    if coalesce(p_title, '') = '' or coalesce(p_content, '') = '' then
        raise exception '제목과 내용을 입력해주세요.' using errcode = '22023';
    end if;
    if p_is_secret and coalesce(p_password, '') = '' then
        raise exception '비밀글은 비밀번호가 필수입니다.' using errcode = '22023';
    end if;
    insert into public.suggestions (title, content, is_secret, password)
    values (p_title, p_content, coalesce(p_is_secret, false),
        case when p_is_secret then extensions.crypt(p_password, extensions.gen_salt('bf', 10)) end);
    return json_build_object('status', 'created');
end $$;

-- 비밀번호가 틀려도 예외를 던지지 않습니다. 예외를 던지면 실패 횟수 기록까지 취소됩니다.
create or replace function public.read_suggestion(
    p_id public.suggestions.id%TYPE, p_password text)
returns json language plpgsql security definer set search_path = '' as $$
declare
    v_row public.suggestions;
    v_ok boolean;
begin
    select * into v_row from public.suggestions s where s.id = p_id for update;
    if not found then
        return json_build_object('status', 'not_found');
    end if;

    -- 통과 조건: 작성자 비밀번호 OR 관리자 비밀번호 (관리자는 잠긴 글도 열람)
    if v_row.is_secret and not app_private.is_admin(p_password) then
        if v_row.locked_until > now() then
            return json_build_object('status', 'locked');
        end if;

        v_ok := case
            when coalesce(p_password, '') = '' or coalesce(v_row.password, '') = '' then false
            when app_private.is_hash(v_row.password)
                then v_row.password = extensions.crypt(p_password, v_row.password)
            else v_row.password = p_password  -- 2단계 실행 전의 옛 글
        end;

        if not v_ok then
            update public.suggestions
            set failed_attempts = case when v_row.failed_attempts >= 9 then 0 else v_row.failed_attempts + 1 end,
                locked_until = case when v_row.failed_attempts >= 9 then now() + interval '10 minutes' end
            where id = v_row.id;
            return json_build_object('status', 'wrong_password');
        end if;

        update public.suggestions set failed_attempts = 0, locked_until = null
        where id = v_row.id and failed_attempts > 0;
    end if;

    return json_build_object('status', 'ok', 'post', json_build_object(
        'id', v_row.id, 'title', v_row.title, 'content', v_row.content,
        'is_secret', coalesce(v_row.is_secret, false), 'created_at', v_row.created_at,
        'admin_reply', v_row.admin_reply, 'admin_reply_created_at', v_row.admin_reply_created_at));
end $$;

-- ---------------------------------------------------------------------
-- 관리자
-- ---------------------------------------------------------------------
create or replace function public.admin_verify(p_admin_password text)
returns json language sql stable security definer set search_path = '' as $$
    select to_json(app_private.is_admin(p_admin_password));
$$;

create or replace function public.admin_list_outings(p_admin_password text)
returns json language plpgsql security definer set search_path = '' as $$
begin
    perform app_private.require_admin(p_admin_password);
    return (select coalesce(json_agg(json_build_object(
        'id', s.id, 'student_id', s.student_id, 'name', s.name, 'type', s.type,
        'destination', s.destination, 'status', s.status,
        'created_at', s.created_at, 'returned_at', s.returned_at
    ) order by s.created_at desc, s.id desc), '[]'::json)
    from public.stay_requests s where s.status <> 'returned');
end $$;

create or replace function public.admin_return_outing(
    p_admin_password text, p_id public.stay_requests.id%TYPE)
returns json language plpgsql security definer set search_path = '' as $$
begin
    perform app_private.require_admin(p_admin_password);
    update public.stay_requests set status = 'returned', returned_at = now()
    where id = p_id and status = 'active';
    return json_build_object('status', 'ok');
end $$;

-- Supabase API는 조건 없는 DELETE를 거부하므로 where 절이 필요합니다.
create or replace function public.admin_reset_outings(p_admin_password text)
returns json language plpgsql security definer set search_path = '' as $$
begin
    perform app_private.require_admin(p_admin_password);
    delete from public.stay_requests where id is not null;
    return json_build_object('status', 'ok');
end $$;

create or replace function public.admin_list_suggestions(p_admin_password text)
returns json language plpgsql security definer set search_path = '' as $$
begin
    perform app_private.require_admin(p_admin_password);
    return app_private.suggestion_list(true);
end $$;

create or replace function public.admin_reply_suggestion(
    p_admin_password text, p_id public.suggestions.id%TYPE, p_reply text)
returns json language plpgsql security definer set search_path = '' as $$
begin
    perform app_private.require_admin(p_admin_password);
    update public.suggestions set admin_reply = p_reply, admin_reply_created_at = now()
    where id = p_id;
    return json_build_object('status', 'ok');
end $$;

create or replace function public.admin_delete_suggestion(
    p_admin_password text, p_id public.suggestions.id%TYPE)
returns json language plpgsql security definer set search_path = '' as $$
begin
    perform app_private.require_admin(p_admin_password);
    delete from public.suggestions where id = p_id;
    return json_build_object('status', 'ok');
end $$;

create or replace function public.admin_reset_suggestions(p_admin_password text)
returns json language plpgsql security definer set search_path = '' as $$
begin
    perform app_private.require_admin(p_admin_password);
    delete from public.suggestions where id is not null;
    return json_build_object('status', 'ok');
end $$;

-- ---------------------------------------------------------------------
-- 실행 권한: 위 공개 함수만 앱(anon)에서 호출할 수 있습니다.
-- ---------------------------------------------------------------------
revoke all on all functions in schema app_private from public, anon, authenticated;

do $$
declare f regprocedure;
begin
    for f in
        select p.oid::regprocedure from pg_proc p
        where p.pronamespace = 'public'::regnamespace
          and p.proname in (
            'request_outing', 'find_outing', 'get_outing', 'return_outing',
            'list_suggestions', 'create_suggestion', 'read_suggestion',
            'admin_verify', 'admin_list_outings', 'admin_return_outing', 'admin_reset_outings',
            'admin_list_suggestions', 'admin_reply_suggestion', 'admin_delete_suggestion',
            'admin_reset_suggestions')
    loop
        execute format('revoke all on function %s from public, anon, authenticated', f);
        execute format('grant execute on function %s to anon', f);
    end loop;
end $$;

notify pgrst, 'reload schema';

commit;
