# Hermes 백엔드

Hermes 개인 AI 에이전트 스킬 데이터(장바구니 / 스케줄 / 식단 …)의 **단일 진실 공급원(source of truth) API**.

- **스택:** NestJS (TypeScript) · Prisma ORM · Supabase(PostgreSQL) · Swagger
- **클라이언트 2종:**
  1. **Hermes 에이전트** — 대화 중 CRUD 를 HTTP tool call 로 수행
  2. **개인 웹사이트 프론트엔드** — 구조화된 데이터 직접 조회 (BFF 경유 권장, 아래 [보안](#보안-주의) 참고)

> **현재 단계: Phase 1 (기반 + 레퍼런스 모듈 1개).**
> 실제 도메인 스키마는 이후 스킬별로 추가됩니다. 지금의 `items` 모듈은 이후 모든 스킬 모듈이 복붙해서 변형할 **템플릿**입니다.

---

## 폴더 구조

```
src/
├─ main.ts                     # 부트스트랩: 전역 ValidationPipe, Swagger, 예외필터
├─ app.module.ts              # 루트 모듈 + 전역 APP_GUARD(ApiKeyGuard)
├─ config/env.validation.ts   # 부팅 시 .env 검증
├─ common/
│  ├─ auth/api-key.guard.ts   # x-api-key 검증 (교체 가능)
│  ├─ auth/public.decorator.ts# @Public() — 가드 예외
│  ├─ filters/http-exception.filter.ts  # 에러 응답 포맷 통일
│  └─ owner/owner.util.ts     # OWNER_ID 기본값 주입
├─ prisma/                    # 전역 PrismaModule + PrismaService
├─ health/health.controller.ts# GET /health (인증 불필요)
└─ items/                     # ⭐ 레퍼런스 CRUD 모듈 (템플릿)
   ├─ items.controller.ts
   ├─ items.service.ts
   └─ dto/{create,update,query}-item.dto.ts
prisma/schema.prisma          # Item 모델 + 공통 규약
```

---

## 데이터 모델 규약 (모든 스킬 모듈이 따름)

모든 테이블 공통 필드:

| 필드 | 설명 |
|---|---|
| `id` | uuid, DB가 `gen_random_uuid()` 로 생성 |
| `ownerId` | 소유자. 단일 사용자 전제로 `.env` 의 `OWNER_ID` 기본값을 채움 (멀티유저 확장 대비) |
| `createdAt` | 생성 시각 |
| `updatedAt` | 수정 시각 (자동 갱신) |

REST 규약 (`<domain>` = `items`, 이후 `cart`/`schedule`/`meals` …):

| 메서드 | 경로 | 설명 |
|---|---|---|
| `GET` | `/<domain>` | 목록 조회 (쿼리 필터/페이지네이션) |
| `GET` | `/<domain>/:id` | 단건 조회 |
| `POST` | `/<domain>` | 생성 |
| `PATCH` | `/<domain>/:id` | 수정 (부분 업데이트) |
| `DELETE` | `/<domain>/:id` | 삭제 |

---

## 셋업 순서

### 1. 의존성 설치

```bash
npm install
```

### 2. Supabase 프로젝트 생성 & 연결

Supabase 는 관리형 PostgreSQL 입니다. 이 프로젝트에서는 **Postgres DB 한 가지만** 사용하고, NestJS 가 Prisma 로 직접 연결합니다 (Supabase 의 anon/service key 는 Phase 1 에서 사용하지 않음 — 자세한 내용은 아래).

1. <https://supabase.com> → **New project** 생성.
   - **Database Password** 를 생성해 안전한 곳에 저장 (connection string 에 들어감, 나중에 다시 못 봄).
   - **Region** 은 가까운 곳 (예: Seoul / Tokyo).
2. **Settings → Database → Connection string** 에서 두 개의 URL 을 복사:

   | 환경변수 | 모드 | 포트 | 용도 |
   |---|---|---|---|
   | `DATABASE_URL` | **Transaction pooler** (Supavisor) | `6543` | 평소 앱 쿼리. 끝에 `?pgbouncer=true` 붙임 |
   | `DIRECT_URL` | **Direct connection** 또는 **Session pooler** | `5432` | `prisma migrate` 전용 |

   > **왜 두 개인가?** 평소 쿼리는 연결 풀러(6543)를 통해 효율적으로 처리하고, 마이그레이션은 트랜잭션 풀러를 거치면 안 되므로 5432 로 붙어야 하기 때문입니다. Prisma 는 `datasource.directUrl` 로 이 분리를 지원합니다.

   > **⚠️ IPv6 주의 (실제로 겪는 흔한 함정):** 새 Supabase 프로젝트의 **Direct connection**(`db.<ref>.supabase.co:5432`)은 **IPv6 전용**이라, IPv6 가 없는 네트워크에서는 `prisma migrate` 가 `P1001 Can't reach database server` 로 실패합니다. 이때는 `DIRECT_URL` 을 **Session pooler**(IPv4 호환)로 바꾸면 됩니다 — 같은 pooler 호스트, 포트 `5432`, username 에 tenant 포함:
   > `postgresql://postgres.<ref>:[PW]@aws-1-<region>.pooler.supabase.com:5432/postgres`
   > (이 프로젝트의 첫 마이그레이션도 이 방식으로 적용했습니다.)

   > **anon key / service_role key 는?** Phase 1 에서는 **불필요**합니다. Prisma 가 connection string + DB 비밀번호로 Postgres 에 직접 붙습니다. 이 키들은 이후 **요청별 사용자 인증(Supabase Auth)** 을 붙일 때 등장하며, 그때 `ApiKeyGuard` 를 교체하면서 사용합니다.

### 3. `.env` 작성

```bash
cp .env.example .env
```

`.env` 를 열어 값을 채웁니다:

```bash
DATABASE_URL="postgresql://postgres.<ref>:[PW]@aws-1-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true"
# Direct(IPv6) 가 안 되면 아래처럼 Session pooler(IPv4) 사용:
DIRECT_URL="postgresql://postgres.<ref>:[PW]@aws-1-<region>.pooler.supabase.com:5432/postgres"
API_KEY="<openssl rand -hex 32 등으로 생성한 긴 랜덤 문자열>"
OWNER_ID="haema"
PORT=3000
```

### 4. Prisma 클라이언트 생성 & 첫 마이그레이션

```bash
npm run prisma:generate          # 타입 클라이언트 생성 (DB 접속 안 함)
npm run prisma:migrate           # = prisma migrate dev — 첫 마이그레이션 (DB 접속함)
```

> `prisma migrate` 는 `.env` 의 `DIRECT_URL` 이 올바르게 설정된 뒤에만 동작합니다.
> 운영 배포 시에는 `npm run prisma:deploy` (= `prisma migrate deploy`) 를 사용합니다.

### 5. 실행

```bash
npm run start:dev                # watch 모드
```

- API: <http://localhost:3000>
- Swagger 문서: <http://localhost:3000/docs>

---

## 인증 (API Key)

`health` / `docs` 를 제외한 모든 엔드포인트는 `x-api-key` 헤더가 필요합니다.

```bash
# 헬스체크 (인증 불필요)
curl http://localhost:3000/health

# 항목 생성 (인증 필요)
curl -X POST http://localhost:3000/items \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"name":"우유","note":"저지방","quantity":2}'

# 목록 조회 (필터/페이지네이션)
curl "http://localhost:3000/items?name=우유&take=20" \
  -H "x-api-key: $API_KEY"

# 단건 조회
curl http://localhost:3000/items/<id> -H "x-api-key: $API_KEY"

# 수정
curl -X PATCH http://localhost:3000/items/<id> \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"quantity":5}'

# 삭제
curl -X DELETE http://localhost:3000/items/<id> -H "x-api-key: $API_KEY"
```

> 키가 없거나 틀리면 `401 Unauthorized`. Swagger UI 우측 상단 **Authorize** 버튼에서 `x-api-key` 를 입력하면 UI 에서도 인증된 요청을 보낼 수 있습니다.

---

## 보안 주의

- **웹사이트 프론트엔드는 브라우저에서 API Key 를 직접 노출하면 안 됩니다.**
  브라우저에 들어간 키는 누구나 개발자 도구로 꺼내 볼 수 있어, 그 키로 DB 전체를 읽고 쓸 수 있게 됩니다.
  **권장 경로:** `브라우저 → (사이트 자체 서버 / BFF) → NestJS`.
  API Key 는 BFF(서버) 환경변수에만 두고, 브라우저는 BFF 의 세션/쿠키로만 통신합니다.

- **인증 교체 가능 구조.** 현재 인증은 단일 `ApiKeyGuard` 로 처리됩니다
  (`src/app.module.ts` 의 `APP_GUARD` → `useClass: ApiKeyGuard`).
  추후 요청별 사용자 인증이 필요해지면, 이 `useClass` 를 `SupabaseAuthGuard` 같은
  것으로 교체하기만 하면 됩니다. 도메인 컨트롤러/서비스는 수정할 필요가 없습니다.

---

## 검증 / 에러 포맷

- **전역 ValidationPipe** (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`):
  DTO 에 정의되지 않은 필드는 거부되고, 타입은 자동 변환됩니다.
- **전역 예외 필터** — 모든 에러 응답이 동일한 모양을 가집니다:

  ```json
  {
    "statusCode": 404,
    "error": "NotFoundException",
    "message": "Item <id> 를 찾을 수 없습니다.",
    "path": "/items/<id>",
    "timestamp": "2026-06-07T00:00:00.000Z"
  }
  ```

---

## 새 스킬 모듈 추가하는 법 (`items` 복제)

1. `prisma/schema.prisma` 에 새 모델 추가 (공통 4필드 + 도메인 필드) → `npm run prisma:migrate`.
2. `src/items/` 를 복사해 `src/<domain>/` 로 이름 변경, 모델명/DTO/필터를 도메인에 맞게 수정.
3. `src/app.module.ts` 의 `imports` 에 새 모듈 추가.
4. **[`docs/API.md`](docs/API.md) 를 같은 커밋에서 갱신** — 새 엔드포인트를 동일한 형식으로 문서화.
   갱신 체크리스트는 `docs/API.md` 의 [문서 유지보수 규칙](docs/API.md#문서-유지보수-규칙) 참고.

> 📖 **전체 API 명세는 [`docs/API.md`](docs/API.md) 에 정리되어 있습니다** (Swagger UI: `/docs`).

---

## 명령어 요약

| 명령 | 설명 |
|---|---|
| `npm run start:dev` | 개발 서버 (watch) |
| `npm run build` | 프로덕션 빌드 |
| `npm run start:prod` | 빌드 결과 실행 |
| `npm run lint` | ESLint (자동 수정) |
| `npm run format` | Prettier 포맷 |
| `npm run prisma:generate` | Prisma 클라이언트 생성 |
| `npm run prisma:migrate` | 개발 마이그레이션 (`migrate dev`) |
| `npm run prisma:deploy` | 운영 마이그레이션 (`migrate deploy`) |
| `npm run prisma:studio` | Prisma Studio (DB GUI) |
