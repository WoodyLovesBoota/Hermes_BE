#!/usr/bin/env bash
# 제네릭 컬렉션 API smoke 테스트.
#
# 검증 흐름 (전부 통과해야 exit 0):
#   health → SSE 구독 시작 → 컬렉션 생성 → 중복 409 → 아이템 배열 삽입 → 조회/검색
#   → 잘못된 필드 type 400 → 스키마 외 key 400 → 아이템 수정/삭제 → SSE 이벤트 수신 확인
#
# 사용법: 저장소 루트에서  bash scripts/smoke.sh
#   (서버가 떠 있어야 하고, .env 의 API_KEY / PORT 를 읽는다)
set -u

cd "$(dirname "$0")/.."

API_KEY=$(grep -E '^API_KEY=' .env | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'")
PORT=$(grep -E '^PORT=' .env | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'")
BASE="${BASE_URL:-http://localhost:${PORT:-3000}}"
COL="smoke_test"
TMP=$(mktemp -d)
SSE_LOG="$TMP/sse.log"
PASS=0
FAIL=0

req() { # req <method> <path> [json-body] → 응답 본문 출력, HTTP 코드는 $TMP/code 파일로
  # (BODY=$(req ...) 는 서브셸이라 변수로는 부모 셸에 코드를 전달할 수 없다)
  local method=$1 path=$2 body=${3:-}
  local args=(-s -w '\n%{http_code}' -X "$method" -H "x-api-key: $API_KEY" -H 'Content-Type: application/json')
  [ -n "$body" ] && args+=(-d "$body")
  local out
  out=$(curl "${args[@]}" "$BASE$path")
  echo "$out" | tail -1 > "$TMP/code"
  echo "$out" | sed '$d'
}

check() { # check <설명> <기대코드> <응답본문> <본문에 포함될 문자열(선택)>
  local desc=$1 want=$2 body=$3 needle=${4:-}
  HTTP_CODE=$(cat "$TMP/code" 2>/dev/null || echo '?')
  if [ "$HTTP_CODE" = "$want" ] && { [ -z "$needle" ] || echo "$body" | grep -q "$needle"; }; then
    echo "  PASS  $desc"
    PASS=$((PASS + 1))
  else
    echo "  FAIL  $desc (HTTP $HTTP_CODE, 기대 $want${needle:+, 필요 문자열: $needle})"
    echo "        응답: $(echo "$body" | head -c 300)"
    FAIL=$((FAIL + 1))
  fi
}

echo "== 컬렉션 API smoke 테스트 ($BASE) =="

# 0. health (인증 불필요)
OUT=$(curl -s -w '\n%{http_code}' "$BASE/api/health")
echo "$OUT" | tail -1 > "$TMP/code"; BODY=$(echo "$OUT" | sed '$d')
check "GET /api/health" 200 "$BODY" '"status":"ok"'

# 잔여물 정리 (결과 무시)
req DELETE "/api/collections/$COL" >/dev/null 2>&1 || true

# 1. SSE 구독을 백그라운드로 시작 (?key= 쿼리 인증)
curl -sN --max-time 30 "$BASE/api/events?key=$API_KEY" >"$SSE_LOG" 2>/dev/null &
SSE_PID=$!
sleep 1

# 2. 컬렉션 생성
BODY=$(req POST /api/collections '{
  "name": "'$COL'",
  "display_name": "스모크 테스트",
  "icon": "flask",
  "schema": {
    "fields": [
      {"key": "title", "type": "text",   "label": "제목"},
      {"key": "url",   "type": "link",   "label": "링크"},
      {"key": "tag",   "type": "tag",    "label": "분류"},
      {"key": "score", "type": "number", "label": "점수"}
    ],
    "default_view": "table"
  }
}')
check "POST /api/collections (생성)" 201 "$BODY" '"name":"'$COL'"'

# 3. 중복 생성 → 409 + 기존 정보
BODY=$(req POST /api/collections '{"name":"'$COL'","display_name":"중복","schema":{"fields":[{"key":"title","type":"text","label":"제목"}]}}')
check "POST 중복 → 409 + 기존 정보" 409 "$BODY" '"existing"'

# 4. 아이템 배열 삽입
BODY=$(req POST "/api/collections/$COL/items" '[
  {"title": "첫째", "url": "https://example.com/1", "tag": "A", "score": 3},
  {"title": "둘째", "url": "https://example.com/2", "tag": "B", "score": 1},
  {"title": "셋째", "tag": "A", "score": 2}
]')
check "POST items (배열 3건)" 201 "$BODY" '"count":3'
ITEM_ID=$(echo "$BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

# 5. 목록 조회 + 검색 + 정렬
BODY=$(req GET "/api/collections/$COL/items?limit=10")
check "GET items (total 3)" 200 "$BODY" '"total":3'
BODY=$(req GET "/api/collections/$COL/items?q=%EB%91%98%EC%A7%B8")   # q=둘째
check "GET items?q=둘째 (검색 1건)" 200 "$BODY" '"total":1'
BODY=$(req GET "/api/collections/$COL/items?sort=score&order=asc&limit=1")
check "GET items?sort=score&order=asc (최저점 먼저)" 200 "$BODY" '"title":"둘째"'

# 6. 잘못된 필드 type → 400 (허용 type 목록 포함)
BODY=$(req POST /api/collections '{"name":"smoke_bad","display_name":"나쁨","schema":{"fields":[{"key":"x","type":"video","label":"X"}]}}')
check "잘못된 type → 400 + 허용 type 목록" 400 "$BODY" 'allowed_types'

# 7. 스키마 외 key → 400 (허용 key 목록 포함)
BODY=$(req POST "/api/collections/$COL/items" '{"title":"넷째","bogus_key":"x"}')
check "스키마 외 key → 400 + 허용 key 목록" 400 "$BODY" 'allowed_keys'

# 8. 아이템 수정 / 삭제
BODY=$(req PATCH "/api/collections/$COL/items/$ITEM_ID" '{"score": 99}')
check "PATCH item (score=99)" 200 "$BODY" '"score":99'
BODY=$(req DELETE "/api/collections/$COL/items/$ITEM_ID")
check "DELETE item" 200 "$BODY" '"deleted":true'

# 9. SSE 이벤트 수신 확인
sleep 1
kill "$SSE_PID" 2>/dev/null; wait "$SSE_PID" 2>/dev/null
grep -q '"type":"collection_created","collection":"'$COL'"' "$SSE_LOG" \
  && { echo "  PASS  SSE collection_created 수신"; PASS=$((PASS+1)); } \
  || { echo "  FAIL  SSE collection_created 미수신"; cat "$SSE_LOG" | head -5; FAIL=$((FAIL+1)); }
grep -q '"type":"items_created","collection":"'$COL'","count":3' "$SSE_LOG" \
  && { echo "  PASS  SSE items_created(count:3) 수신"; PASS=$((PASS+1)); } \
  || { echo "  FAIL  SSE items_created 미수신"; FAIL=$((FAIL+1)); }

# 10. 컬렉션 삭제 (정리)
BODY=$(req DELETE "/api/collections/$COL")
check "DELETE collection" 200 "$BODY" '"deleted":true'

rm -rf "$TMP"
echo "== 결과: PASS $PASS / FAIL $FAIL =="
[ "$FAIL" -eq 0 ]
