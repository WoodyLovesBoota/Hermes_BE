# Hermes API

Hermes 에이전트 스킬 데이터의 단일 진실 공급원(API). NestJS + Prisma + Supabase(Postgres).

- **Base URL**: `http://localhost:3000` (포트는 `PORT` 환경변수, 기본 `3000`)
- **Swagger UI**: [`/docs`](http://localhost:3000/docs) — `x-api-key` 를 UI 에서 입력해 그대로 호출 가능
- 모든 도메인 엔드포인트는 **`x-api-key` 헤더 인증 필수** (`/health` 만 예외)

> 이 문서는 코드와 함께 갱신됩니다. 변경 시 맨 아래 [문서 유지보수 규칙](#문서-유지보수-규칙) 을 따르세요.

---

## 공통 규약

### 인증

`/health` 를 제외한 모든 요청에 API 키 헤더가 필요합니다.

```
x-api-key: <API_KEY>
```

키가 없거나 틀리면 `401 Unauthorized` 를 반환합니다.

### 요청 검증

전역 `ValidationPipe` 적용:

- **정의되지 않은 필드**를 보내면 `400` (`forbidNonWhitelisted`). DTO 에 없는 필드는 거부됩니다.
- 쿼리스트링 등은 타입 자동 변환(`transform`)됩니다.
- 경로의 `:id` 는 **UUID** 여야 합니다. 형식이 틀리면 `400`.
- `ownerId` / `createdAt` / `updatedAt` 은 서버가 채웁니다(요청 본문에 넣지 않습니다).

### 응답 공통 필드

생성/조회 응답의 모든 레코드는 아래 공통 필드를 포함합니다.

| 필드 | 타입 | 설명 |
|---|---|---|
| `id` | string(uuid) | 기본키 (DB 가 `gen_random_uuid()` 로 생성) |
| `ownerId` | string | 소유자 (단일 사용자 전제, `OWNER_ID` 로 채움) |
| `createdAt` | string(ISO) | 생성 시각 |
| `updatedAt` | string(ISO) | 수정 시각 (자동 갱신) |

### 에러 포맷

모든 에러는 동일한 JSON 형태로 반환됩니다.

```json
{
  "statusCode": 404,
  "error": "NotFoundException",
  "message": "장소 <id> 를 찾을 수 없습니다.",
  "path": "/places/<id>",
  "timestamp": "2026-06-10T00:00:00.000Z"
}
```

검증 실패(`400`) 시 `message` 는 문자열 배열일 수 있습니다.

### 페이지네이션 (목록 조회 공통)

모든 `GET /<domain>` 목록 조회는 아래 쿼리 파라미터를 지원합니다.

| 파라미터 | 타입 | 기본값 | 설명 |
|---|---|---|---|
| `skip` | int (≥0) | `0` | 건너뛸 개수 |
| `take` | int (≥1) | 도메인별 (아래 표 참고) | 가져올 개수 |

| 도메인 | `take` 기본값 | 정렬 |
|---|---|---|
| items / cart / places | `50` | `createdAt` 내림차순 |
| fridge | `100` | `createdAt` 내림차순 |
| food | `200` | `createdAt` **오름차순**(먹은 순서) |

---

## 엔드포인트 요약

| 메서드 | 경로 | 인증 | 설명 |
|---|---|:---:|---|
| `GET` | `/health` | ❌ | 헬스체크 |
| `POST` | `/items` | ✅ | 항목 생성 |
| `GET` | `/items` | ✅ | 항목 목록 조회 |
| `GET` | `/items/:id` | ✅ | 항목 단건 조회 |
| `PATCH` | `/items/:id` | ✅ | 항목 수정 |
| `DELETE` | `/items/:id` | ✅ | 항목 삭제 |
| `POST` | `/cart` | ✅ | 장바구니 항목 생성 |
| `GET` | `/cart` | ✅ | 장바구니 목록 조회 |
| `GET` | `/cart/:id` | ✅ | 장바구니 항목 단건 조회 |
| `PATCH` | `/cart/:id` | ✅ | 장바구니 항목 수정 |
| `DELETE` | `/cart/:id` | ✅ | 장바구니 항목 삭제 |
| `POST` | `/places` | ✅ | 장소 생성 |
| `GET` | `/places` | ✅ | 장소 목록 조회 |
| `GET` | `/places/:id` | ✅ | 장소 단건 조회 |
| `PATCH` | `/places/:id` | ✅ | 장소 수정 |
| `DELETE` | `/places/:id` | ✅ | 장소 삭제 |
| `POST` | `/food` | ✅ | 식단 기록 생성 |
| `GET` | `/food` | ✅ | 식단 목록 조회 |
| `GET` | `/food/:id` | ✅ | 식단 기록 단건 조회 |
| `PATCH` | `/food/:id` | ✅ | 식단 기록 수정 |
| `DELETE` | `/food/:id` | ✅ | 식단 기록 삭제 |
| `POST` | `/fridge` | ✅ | 냉장고 재고 생성 |
| `GET` | `/fridge` | ✅ | 냉장고 재고 목록 조회 |
| `GET` | `/fridge/:id` | ✅ | 냉장고 재고 단건 조회 |
| `PATCH` | `/fridge/:id` | ✅ | 냉장고 재고 수정 |
| `DELETE` | `/fridge/:id` | ✅ | 냉장고 재고 삭제 |
| `GET` | `/briefing` | ✅ | 모닝 브리핑 조회 (항상 완전한 형태) |
| `PUT` | `/briefing` | ✅ | 모닝 브리핑 전체 저장 (upsert) |
| `PATCH` | `/briefing` | ✅ | 모닝 브리핑 일부 섹션 갱신 |

---

## Health (헬스체크)

### `GET /health`

- **인증 불필요** (`@Public()`).
- 응답 `200`: `{ "status": "ok", "timestamp": "<ISO>" }`

```bash
curl http://localhost:3000/health
```

---

## Items (레퍼런스 CRUD)

모든 스킬 모듈의 템플릿이 되는 기본 CRUD.

### 본문 필드

| 필드 | 타입 | 필수 | 기본값 | 설명 |
|---|---|:---:|---|---|
| `name` | string | ✅ | — | 항목 이름 |
| `note` | string | ❌ | — | 메모 |
| `quantity` | int (≥0) | ❌ | `1` | 수량 |

### `POST /items` — 생성

```json
{ "name": "우유", "note": "저지방", "quantity": 2 }
```

응답 `201`: 생성된 레코드 (공통 필드 + 위 필드).

### `GET /items` — 목록 조회

| 파라미터 | 타입 | 설명 |
|---|---|---|
| `name` | string | 이름 부분검색 (대소문자 무시) |
| `skip` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |
| `take` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |

### `GET /items/:id` — 단건 조회

- 응답 `200`: 레코드. 없으면 `404`.

### `PATCH /items/:id` — 수정 (부분 업데이트)

- 본문: 위 필드 중 일부만.
- 응답 `200`: 수정된 레코드.

### `DELETE /items/:id` — 삭제

- 응답 `200`: `{ "id": "<uuid>", "deleted": true }`

---

## Cart (장바구니)

단일 사용자 전제라 별도 Cart 부모 없이 플랫한 항목 리스트입니다.

### 본문 필드

| 필드 | 타입 | 필수 | 기본값 | 설명 |
|---|---|:---:|---|---|
| `name` | string | ✅ | — | 상품명 |
| `note` | string | ❌ | — | 메모 |
| `quantity` | int (≥0) | ❌ | `1` | 수량 |
| `price` | int (≥0) | ❌ | — | 단가(원) |
| `checked` | boolean | ❌ | `false` | 구매 체크 여부 |

### `POST /cart` — 생성

```json
{ "name": "우유", "note": "저지방 1L", "quantity": 2, "price": 2500, "checked": false }
```

응답 `201`: 생성된 레코드.

### `GET /cart` — 목록 조회

| 파라미터 | 타입 | 설명 |
|---|---|---|
| `name` | string | 상품명 부분검색 (대소문자 무시) |
| `checked` | boolean | 구매 체크 여부 필터 (`true`/`false`) |
| `skip` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |
| `take` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |

### `GET /cart/:id` — 단건 조회

- 응답 `200`: 레코드. 없으면 `404`.

### `PATCH /cart/:id` — 수정 (부분 업데이트)

- 본문: 위 필드 중 일부만. 예: `{ "checked": true }`
- 응답 `200`: 수정된 레코드.

### `DELETE /cart/:id` — 삭제

- 응답 `200`: `{ "id": "<uuid>", "deleted": true }`

```bash
curl "http://localhost:3000/cart?checked=false" -H "x-api-key: $API_KEY"
```

---

## Places (저장된 장소)

가고 싶은/저장한 장소 목록. `query` 는 구글맵 검색에 쓰는 검색어 또는 `"위도,경도"` 문자열입니다.

### 본문 필드

| 필드 | 타입 | 필수 | 기본값 | 설명 |
|---|---|:---:|---|---|
| `name` | string | ✅ | — | 장소명 |
| `category` | string | ✅ | — | 카테고리 (자유 문자열: 맛집/카페/데이트 등) |
| `query` | string | ❌ | `name` 값 | 구글맵 검색어 또는 `"위도,경도"`. 생략 시 서버가 `name` 으로 채움 |
| `note` | string | ❌ | — | 메모 |
| `image` | string | ❌ | — | 이미지 URL |

> `query` 를 비우거나 공백만 보내면 서버가 `name` 값으로 자동 채웁니다.

### `POST /places` — 생성

```json
{ "name": "스시 오마카세", "category": "맛집", "query": "37.5665,126.9780", "note": "예약 필수", "image": "https://example.com/photo.jpg" }
```

응답 `201`: 생성된 레코드 (공통 필드 + 위 필드, `query` 는 항상 채워짐).

### `GET /places` — 목록 조회

| 파라미터 | 타입 | 설명 |
|---|---|---|
| `name` | string | 장소명 부분검색 (대소문자 무시) |
| `category` | string | 카테고리 **정확 일치** 필터 |
| `skip` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |
| `take` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |

### `GET /places/:id` — 단건 조회

- 응답 `200`: 레코드. 없으면 `404`.

### `PATCH /places/:id` — 수정 (부분 업데이트)

- 본문: 위 필드 중 일부만. 예: `{ "image": "https://example.com/new.jpg" }`
- 응답 `200`: 수정된 레코드.

### `DELETE /places/:id` — 삭제

- 응답 `200`: `{ "id": "<uuid>", "deleted": true }`

```bash
curl "http://localhost:3000/places?category=맛집" -H "x-api-key: $API_KEY"
```

---

## Food (식단 기록)

먹은 음식의 영양소/칼로리 기록. `loggedDate` 는 클라이언트(로컬 타임존)가 계산한 달력상의 날짜를 그대로 보관합니다(타임존 변환 문제 회피).

### 본문 필드

| 필드 | 타입 | 필수 | 기본값 | 설명 |
|---|---|:---:|---|---|
| `food` | string | ✅ | — | 음식명 |
| `carbs` | number (≥0) | ✅ | — | 탄수화물 g |
| `protein` | number (≥0) | ✅ | — | 단백질 g |
| `fat` | number (≥0) | ✅ | — | 지방 g |
| `kcal` | number (≥0) | ✅ | — | 칼로리 |
| `loggedDate` | string | ✅ | — | 기록 날짜 `"YYYY-MM-DD"` (형식 검증) |

### `POST /food` — 생성

```json
{ "food": "현미밥", "carbs": 45.5, "protein": 5.2, "fat": 1.1, "kcal": 220, "loggedDate": "2026-06-08" }
```

응답 `201`: 생성된 레코드.

### `GET /food` — 목록 조회

먹은 순서대로(`createdAt` 오름차순) 반환합니다. `take` 기본값은 `200`.

| 파라미터 | 타입 | 설명 |
|---|---|---|
| `date` | string | 기록 날짜 `"YYYY-MM-DD"` **정확 일치** (그 날짜의 기록만) |
| `food` | string | 음식명 부분검색 (대소문자 무시) |
| `skip` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |
| `take` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |

### `GET /food/:id` — 단건 조회

- 응답 `200`: 레코드. 없으면 `404`.

### `PATCH /food/:id` — 수정 (부분 업데이트)

- 본문: 위 필드 중 일부만.
- 응답 `200`: 수정된 레코드.

### `DELETE /food/:id` — 삭제

- 응답 `200`: `{ "id": "<uuid>", "deleted": true }`

```bash
curl "http://localhost:3000/food?date=2026-06-08" -H "x-api-key: $API_KEY"
```

---

## Fridge (냉장고 재고)

냉장고에 있는 재료 재고. `quantity` 는 자유 표현 문자열(`"2개"`, `"500g"`, `"반 통"`)이고, `expiresAt` 은 실제 유통기한 시각이라 ISO 8601 날짜로 받습니다. `icon` 은 재료를 나타내는 이모지를 텍스트로 받습니다(예: `"🍉"`).

### 본문 필드

| 필드 | 타입 | 필수 | 기본값 | 설명 |
|---|---|:---:|---|---|
| `name` | string | ✅ | — | 재료명 |
| `icon` | string | ❌ | — | 이모지 아이콘 (텍스트 형식, 예: `"🍉"`, 최대 16자) |
| `quantity` | string | ❌ | — | 수량/양 (자유 표현: `"2개"`, `"500g"`, `"반 통"`) |
| `category` | string | ❌ | — | 분류 (야채/육류/유제품/양념 등) |
| `expiresAt` | string(ISO 8601) | ❌ | — | 유통기한. 서버가 `DateTime` 으로 저장 |
| `note` | string | ❌ | — | 메모 |

### `POST /fridge` — 생성

```json
{ "name": "대파", "icon": "🥬", "quantity": "2개", "category": "야채", "expiresAt": "2026-06-15T00:00:00.000Z", "note": "찌개용" }
```

응답 `201`: 생성된 레코드.

### `GET /fridge` — 목록 조회

`take` 기본값은 `100`.

| 파라미터 | 타입 | 설명 |
|---|---|---|
| `name` | string | 재료명 부분검색 (대소문자 무시) |
| `category` | string | 분류 **정확 일치** 필터 |
| `expiringBefore` | string(ISO 8601) | 이 날짜 **이전** 유통기한 항목만 (곧 상하는 것 조회용, `expiresAt` 이 없는 항목은 자동 제외) |
| `skip` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |
| `take` | int | [페이지네이션](#페이지네이션-목록-조회-공통) |

### `GET /fridge/:id` — 단건 조회

- 응답 `200`: 레코드. 없으면 `404`.

### `PATCH /fridge/:id` — 수정 (부분 업데이트)

- 본문: 위 필드 중 일부만. `expiresAt` 전달 시 `DateTime` 으로 변환해 덮어씁니다.
- 응답 `200`: 수정된 레코드.

### `DELETE /fridge/:id` — 삭제

- 응답 `200`: `{ "id": "<uuid>", "deleted": true }`

```bash
curl "http://localhost:3000/fridge?expiringBefore=2026-06-12T00:00:00.000Z" -H "x-api-key: $API_KEY"
```

---

## Briefing (모닝 브리핑)

다른 도메인과 달리 **목록 CRUD 가 아니라 사용자당 단일 스냅샷**입니다. 별도 `:id` 가 없고 경로는 항상 `/briefing` 하나입니다.

- **에이전트**가 외부 데이터(날씨/환율/뉴스/일정/단백질)를 모아 `PUT /briefing` 으로 통째로 저장합니다.
- **프론트**는 `GET /briefing` 으로 정규화된 **전체 형태**를 읽어 그대로 렌더합니다.

### 형식 보증 (중요)

`GET /briefing` 은 **항상 모든 키가 존재하는 완전한 `Briefing` 객체**를 `200` 으로 반환합니다 (저장 전이면 빈 스켈레톤). 빈 값 규칙:

- `schedule` · `weather.hours` · `fx.rates` · `news` · `news[].items` → 빈 배열 `[]`
- `rain.peakWindow` · `fx.updatedAt` · `fx.rates[].change` · `schedule[].tag` → `null`
- 숫자 필드는 항상 `number`, 불리언은 항상 `boolean`
- 톤 제약: 일정/태그 `tone` 은 `coral|blue|green|amber|grape` 5종, 뉴스 그룹 `tone` 은 `coral|blue|green` 3종
- `time` 은 `"HH:MM"` 24시간 포맷

> 저장(`PUT`/`PATCH`) 시 위 형식을 **중첩 객체까지 검증**합니다. 계약에 없는 키를 보내면 `400` (`forbidNonWhitelisted`), 톤/시간 형식이 틀려도 `400`.

### 본문 구조 (`PUT /briefing` — 전체 저장)

최상위 6개 섹션이 **모두 필수**입니다.

| 섹션 | 타입 | 설명 |
|---|---|---|
| `weather` | object | 날씨 (아래) |
| `rain` | object | 비/외출 참고 (아래) |
| `schedule` | array | 오늘 일정 (없으면 `[]`) |
| `protein` | object | 단백질 현황 (아래) |
| `fx` | object | 환율 (아래) |
| `news` | array | 뉴스 그룹 (없으면 `[]`) |

**`weather`** — `region`(string), `temp`(number), `emoji`(string), `condition`(string), `high`(number), `low`(number), `humidity`(number 0~100), `hours`(array). `hours[]`: `time`(`"HH:MM"`), `emoji`(string), `condition`(string), `temp`(number), `pop`(number 0~100), `rain`(boolean).

**`rain`** — `pop`(number 0~100), `peakWindow`(string | null), `advice`(string).

**`schedule[]`** — `emoji`(string), `title`(string), `sub`(string, `"시각 · 장소"` 완성된 한 줄), `tag`(object | null, 선택). `tag`: `label`(string), `tone`(`coral|blue|green|amber|grape`).

**`protein`** — `goal`(number ≥0), `intake`(number ≥0), `remaining`(number, 초과 시 음수 가능), `percent`(number, 100 초과 가능), `status`(string), `coaching`(string).

**`fx`** — `base`(string, 통화 코드), `updatedAt`(string | null), `rates`(array). `rates[]`: `flag`(string), `code`(string), `label`(string), `rate`(number), `change`(object | null). `change`: `amount`(number), `percent`(number), `up`(boolean).

**`news[]`** — `label`(string), `tone`(`coral|blue|green`), `items`(array). `items[]`: `headline`(string), `url`(string).

### `GET /briefing` — 조회

- **인증 필요.** 응답 `200`: 위 구조 그대로의 완전한 `Briefing` 객체. 저장 전이면 빈 스켈레톤.

```bash
curl "http://localhost:3000/briefing" -H "x-api-key: $API_KEY"
```

### `PUT /briefing` — 전체 저장 (upsert)

- 본문: 위 6개 섹션 전체. 사용자당 1행을 **upsert** (기존 스냅샷을 통째로 덮어씀).
- 응답 `200`: 저장 후 정규화된 전체 `Briefing` 객체.

```bash
curl -X PUT "http://localhost:3000/briefing" \
  -H "x-api-key: $API_KEY" -H "Content-Type: application/json" \
  -d '{
    "weather": { "region": "싱가포르", "temp": 27.1, "emoji": "☁️", "condition": "흐림", "high": 31.2, "low": 24.0, "humidity": 87, "hours": [] },
    "rain": { "pop": 80, "peakWindow": "10:00~11:00", "advice": "우산 챙기는 게 좋겠다이" },
    "schedule": [{ "emoji": "🦷", "title": "치과 예약", "sub": "14:00 · 강남", "tag": { "label": "예약", "tone": "blue" } }],
    "protein": { "goal": 120, "intake": 99.0, "remaining": 21.0, "percent": 82, "status": "부족", "coaching": "목표까지 21.0g 남았다이" },
    "fx": { "base": "KRW", "updatedAt": null, "rates": [] },
    "news": [{ "label": "🇰🇷 한국", "tone": "coral", "items": [{ "headline": "헤드라인", "url": "https://example.com/1" }] }]
  }'
```

### `PATCH /briefing` — 일부 섹션 갱신

- 본문: 위 6개 섹션 중 **일부만**. 제공된 섹션만 덮어쓰고 나머지는 유지됩니다. (스냅샷이 없으면 빈 스켈레톤 위에 병합해 생성.)
- 제공한 섹션은 `PUT` 과 동일하게 **전체 형태로** 검증됩니다(섹션 단위 통째 교체, 섹션 내부 부분 병합 아님).
- 응답 `200`: 갱신 후 정규화된 전체 `Briefing` 객체.

```bash
# 단백질 현황만 갱신
curl -X PATCH "http://localhost:3000/briefing" \
  -H "x-api-key: $API_KEY" -H "Content-Type: application/json" \
  -d '{ "protein": { "goal": 120, "intake": 110.0, "remaining": 10.0, "percent": 92, "status": "부족", "coaching": "조금만 더 먹자이" } }'
```

---

## 문서 유지보수 규칙

API(엔드포인트)를 추가·변경·삭제하면 **반드시 같은 작업/커밋에서 이 문서를 갱신**합니다.

### 갱신 항목과 출처(체크리스트)

| 갱신 대상 | 출처 파일 |
|---|---|
| 경로 / 메서드 / 인증 | `src/<domain>/*.controller.ts` |
| 본문 필드 · 검증 · 필수 여부 | `src/<domain>/dto/*.ts` (`class-validator` 데코레이터) |
| 기본값 · 부가 동작(자동 채움, 변환, 정렬 등) | `src/<domain>/*.service.ts` |
| 저장 스키마 | `prisma/schema.prisma` |

- [엔드포인트 요약](#엔드포인트-요약) 표와 해당 **도메인 섹션** 둘 다 갱신할 것.
- 필드 표의 **필수/기본값**은 DTO(`@IsOptional`, `default`)와 서비스 코드를 보고 정확히 반영.
- 특이 동작(예: Places 의 `query` 자동 채움, Food 의 `createdAt` 오름차순 정렬, Fridge 의 `expiresAt` 변환)은 **서비스 코드**를 확인해 반영.

### 새 도메인 모듈을 추가했다면

1. [엔드포인트 요약](#엔드포인트-요약) 표에 5개 라우트(POST/GET/GET:id/PATCH/DELETE)를 추가.
2. 새 도메인 섹션(`## <Domain>`)을 추가. 기존 `Items` / `Cart` / `Places` 섹션을 템플릿으로 복제하여:
   - 본문 필드 표 (DTO 기준)
   - 각 엔드포인트 설명 + 요청 예시 (서비스 기준)
3. 페이지네이션 기본값/정렬이 다르면 [페이지네이션](#페이지네이션-목록-조회-공통) 표에도 반영.
