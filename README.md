# 농협구례교육원 통합관리앱

농협구례교육원 교육생이 로그인 없이 휴대폰에서 바로 쓰는 웹앱입니다. 외출/외박 신청과 복귀, 시설 안내, 생활 안내, 건의사항, 퇴실 시 주의사항, 수료의견 작성을 한곳에 모았습니다.

- **앱 주소:** https://nh-gurye-edu.vercel.app
- **기획·제작:** 유승훈

## 사용 안내

이 앱은 농협구례교육원에서 사용하려고 만들었습니다. 다른 교육원이나 기관에서 사용하고 싶다면 복사하거나 배포하기 전에 [Issues](https://github.com/krom4146/nh-gurye-edu-app/issues)에 글을 남겨 제작자에게 먼저 문의해 주세요.

농협 로고, 글꼴, 공개 라이브러리 등 외부 자료의 권리는 각 권리자에게 있습니다.

---

## 🛠️ 데이터베이스 (Supabase) 초기 설정 방법

앱을 새 환경에 설치할 때 필요한 순서입니다. 데이터 관리를 위해 **Supabase** 프로젝트를 생성해야 합니다.

1. [Supabase 공식 홈페이지](https://supabase.com/)에 회원가입 후 로그인합니다.
2. 새 프로젝트(New Project)를 생성합니다.
3. 프로젝트가 생성되면 톱니바퀴 아이콘(`Project Settings`) -> `API` 메뉴로 이동합니다.
4. 거기서 **`Project URL`**과 **`Project API keys (anon, public)`** 값을 복사합니다. 이 두 값이 Vercel 배포 시 입력할 환경변수입니다.
5. Supabase의 `SQL Editor`에서 아래 순서대로 파일 내용을 복사+붙여넣기 한 후 실행(Run)합니다. **4개를 모두 실행해야 앱이 동작하고 개인정보가 보호됩니다.**
   1. `suggestions_schema.sql` — 테이블 생성
   2. `db/01_functions.sql` — 데이터 접근과 비밀번호 확인 함수 생성
   3. 관리자 비밀번호 설정 (12자 이상, 코드나 파일에 남기지 마세요)
      ```sql
      select app_private.set_admin_password('새 비밀번호');
      ```
      SQL Editor는 실행한 쿼리를 자동 저장하므로, 실행 후 이 쿼리를 삭제하세요.
   4. `db/02_lockdown.sql` — 테이블 직접 접근 차단

> **⚠️ 이전 버전을 이미 사용 중인 경우**: 관리자 비밀번호가 공개 코드에 들어 있던 버전입니다. 외출 중인 교육생이 없을 때 `db/01_functions.sql` 실행 → 새 관리자 비밀번호 설정 → 앱 업데이트 배포 및 확인 → `db/02_lockdown.sql` 실행 순서로 전환하세요. 함수를 먼저 만들지 않고 앱만 업데이트하면 외출 신청과 건의사항이 동작하지 않습니다.

관리자 비밀번호를 바꿀 때도 3번의 SQL을 다시 실행하면 됩니다.

---

### 💻 로컬 개발 환경 실행 방법

로컬에서 개발 및 테스트를 진행하려면, 프로젝트의 최상단 경로에 `.env` 파일을 만들고 아래와 같이 복사한 Supabase 키를 입력하세요.

```env
VITE_SUPABASE_URL=여기에_SUPABASE_URL_입력
VITE_SUPABASE_ANON_KEY=여기에_SUPABASE_ANON_KEY_입력
```

명령어 실행:
```bash
npm install
npm run dev
```

### 🧪 테스트

```bash
npm test       # DB 함수와 접근 차단 테스트 (로컬 임시 DB 사용, 운영 DB에 접속하지 않음)
npm run mock   # 화면 확인용 가짜 Supabase (http://127.0.0.1:54321)
```

`npm run mock`을 켜 둔 채 `.env`의 `VITE_SUPABASE_URL`을 `http://127.0.0.1:54321`로 바꾸면 운영 데이터 없이 화면을 확인할 수 있습니다.
