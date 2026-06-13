/**
 * 출력 계약(Briefing 형식)의 단일 보증점.
 *
 * 저장된 스냅샷(쓰기 시 DTO 로 검증됨)을 프론트가 기대하는 정확한 형태로 만든다:
 *   - 모든 키가 항상 존재
 *   - 비어있을 때: schedule / weather.hours / fx.rates / news / items → 빈 배열 []
 *   - rain.peakWindow / fx.updatedAt / rates[].change / schedule[].tag → null
 *   - 숫자 필드는 항상 number, 불리언은 항상 boolean
 *
 * 저장 전(스냅샷 없음)이거나 PATCH 로 일부 섹션만 채워진 경우에도 깨지지 않게,
 * 읽기 시점에 모든 섹션/필드를 기본값으로 채운다. 검증을 통과한 데이터가 들어오므로
 * 실제로는 통과 경로지만, 계약을 코드로 못박아 두는 방어선 역할을 한다.
 */

// ── 좁히기 헬퍼 ────────────────────────────────────────────────────────────────
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const bool = (v: unknown): boolean => v === true;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const nullableStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);

const TAG_TONES = ['coral', 'blue', 'green', 'amber', 'grape'];
const NEWS_TONES = ['coral', 'blue', 'green'];
const tagTone = (v: unknown): string => (TAG_TONES.includes(v as string) ? (v as string) : 'blue');
const newsTone = (v: unknown): string =>
  NEWS_TONES.includes(v as string) ? (v as string) : 'coral';

// ── 섹션별 정규화 ──────────────────────────────────────────────────────────────
function normalizeWeather(v: unknown) {
  const o = rec(v);
  return {
    region: str(o.region),
    temp: num(o.temp),
    emoji: str(o.emoji),
    condition: str(o.condition),
    high: num(o.high),
    low: num(o.low),
    humidity: num(o.humidity),
    hours: list(o.hours).map((h) => {
      const x = rec(h);
      return {
        time: str(x.time),
        emoji: str(x.emoji),
        condition: str(x.condition),
        temp: num(x.temp),
        pop: num(x.pop),
        rain: bool(x.rain),
      };
    }),
  };
}

function normalizeRain(v: unknown) {
  const o = rec(v);
  return {
    pop: num(o.pop),
    peakWindow: nullableStr(o.peakWindow),
    advice: str(o.advice),
  };
}

function normalizeScheduleItem(v: unknown) {
  const o = rec(v);
  const tagSource = o.tag;
  const tag =
    tagSource == null
      ? null
      : (() => {
          const t = rec(tagSource);
          return { label: str(t.label), tone: tagTone(t.tone) };
        })();
  return {
    emoji: str(o.emoji),
    title: str(o.title),
    sub: str(o.sub),
    tag,
  };
}

function normalizeProtein(v: unknown) {
  const o = rec(v);
  return {
    goal: num(o.goal),
    intake: num(o.intake),
    remaining: num(o.remaining),
    percent: num(o.percent),
    status: str(o.status),
    coaching: str(o.coaching),
  };
}

function normalizeFx(v: unknown) {
  const o = rec(v);
  return {
    base: str(o.base, 'KRW'),
    updatedAt: nullableStr(o.updatedAt),
    rates: list(o.rates).map((r) => {
      const x = rec(r);
      const changeSource = x.change;
      const change =
        changeSource == null
          ? null
          : (() => {
              const c = rec(changeSource);
              return { amount: num(c.amount), percent: num(c.percent), up: bool(c.up) };
            })();
      return {
        flag: str(x.flag),
        code: str(x.code),
        label: str(x.label),
        rate: num(x.rate),
        change,
      };
    }),
  };
}

function normalizeNews(v: unknown) {
  return list(v).map((g) => {
    const o = rec(g);
    return {
      label: str(o.label),
      tone: newsTone(o.tone),
      items: list(o.items).map((i) => {
        const x = rec(i);
        return { headline: str(x.headline), url: str(x.url) };
      }),
    };
  });
}

/** 저장 행에서 읽어들이는 섹션 컬럼(타입은 JSON 이라 unknown). */
export interface BriefingSections {
  weather?: unknown;
  rain?: unknown;
  schedule?: unknown;
  protein?: unknown;
  fx?: unknown;
  news?: unknown;
}

/**
 * 전체 브리핑을 계약 형태로 정규화.
 * row 가 null(아직 저장 전)이면 빈 스켈레톤을 반환한다 → GET 은 항상 200 + 완전한 형태.
 */
export function normalizeBriefing(row: BriefingSections | null | undefined) {
  const r = row ?? {};
  return {
    weather: normalizeWeather(r.weather),
    rain: normalizeRain(r.rain),
    schedule: list(r.schedule).map(normalizeScheduleItem),
    protein: normalizeProtein(r.protein),
    fx: normalizeFx(r.fx),
    news: normalizeNews(r.news),
  };
}
