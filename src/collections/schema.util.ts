import { BadRequestException } from '@nestjs/common';

/**
 * 컬렉션 스키마 검증 유틸.
 *
 * 여기의 화이트리스트 검증이 "에이전트가 어떤 스키마를 만들어도 프론트가 항상
 * 그릴 수 있다"는 시스템 전체의 보장이다. 프론트의 필드 렌더러는 아래 FIELD_TYPES
 * 만 구현하므로, 이 목록 밖의 type 은 반드시 400 으로 거부해야 한다.
 *
 * 에러 메시지에는 항상 허용 값 목록을 포함한다 — 에이전트(Hermes)가 에러를 읽고
 * 스스로 요청을 고쳐 재시도할 수 있게 하기 위함이다.
 */

export const FIELD_TYPES = ['text', 'link', 'image', 'tag', 'date', 'number', 'boolean'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const VIEWS = ['table', 'card', 'bento', 'checklist', 'feed', 'dashboard', 'board', 'steps', 'adaptive'] as const;
export type ViewType = (typeof VIEWS)[number];

/** 컬렉션 name 규칙: 영문 snake_case, 2~41자 */
export const COLLECTION_NAME_RE = /^[a-z][a-z0-9_]{1,40}$/;
/** 필드 key 규칙: 영문 snake_case, 1~41자 */
export const FIELD_KEY_RE = /^[a-z][a-z0-9_]{0,40}$/;

export interface CollectionField {
  key: string;
  type: FieldType;
  label: string;
}

export interface CollectionSchema {
  fields: CollectionField[];
  default_view: ViewType;
}

function bad(message: string, details?: Record<string, unknown>): never {
  throw new BadRequestException({ message, error: 'BadRequest', ...(details ? { details } : {}) });
}

/**
 * schema 입력을 검증하고 정규화된 형태({fields, default_view})로 반환한다.
 * 알 수 없는 최상위 key / 필드 속성은 버리고(정규화), 값이 잘못되면 400.
 */
export function parseSchema(input: unknown): CollectionSchema {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    bad(`schema 는 {"fields": [...], "default_view": ${VIEWS.map((v) => `"${v}"`).join('|')}} 형태의 객체여야 합니다.`);
  }
  const raw = input as Record<string, unknown>;

  if (!Array.isArray(raw.fields) || raw.fields.length === 0) {
    bad('schema.fields 는 최소 1개 이상의 {key, type, label} 배열이어야 합니다.');
  }

  const fields: CollectionField[] = [];
  const seen = new Set<string>();
  for (const [i, f] of (raw.fields as unknown[]).entries()) {
    if (typeof f !== 'object' || f === null || Array.isArray(f)) {
      bad(`schema.fields[${i}] 는 {key, type, label} 객체여야 합니다.`);
    }
    const field = f as Record<string, unknown>;
    const key = field.key;
    const type = field.type;
    const label = field.label;

    if (typeof key !== 'string' || !FIELD_KEY_RE.test(key)) {
      bad(
        `schema.fields[${i}].key "${String(key)}" 가 유효하지 않습니다. ` +
          `영문 snake_case (정규식 ${FIELD_KEY_RE.source}) 만 허용됩니다.`,
      );
    }
    if (seen.has(key)) {
      bad(`schema.fields 에 key "${key}" 가 중복되었습니다.`);
    }
    seen.add(key);

    if (typeof type !== 'string' || !(FIELD_TYPES as readonly string[]).includes(type)) {
      bad(
        `필드 "${key}" 의 type "${String(type)}" 은 허용되지 않습니다. ` +
          `허용 type: ${FIELD_TYPES.join(', ')}. 이 목록 중 하나로 수정해 재시도하세요.`,
        { allowed_types: [...FIELD_TYPES] },
      );
    }
    if (typeof label !== 'string' || label.trim() === '') {
      bad(`필드 "${key}" 의 label 은 비어 있지 않은 문자열이어야 합니다.`);
    }

    fields.push({ key, type: type as FieldType, label: label.trim() });
  }

  let view: ViewType = 'table';
  if (raw.default_view !== undefined) {
    if (
      typeof raw.default_view !== 'string' ||
      !(VIEWS as readonly string[]).includes(raw.default_view)
    ) {
      bad(
        `default_view "${String(raw.default_view)}" 는 허용되지 않습니다. 허용 값: ${VIEWS.join(', ')}.`,
        { allowed_views: [...VIEWS] },
      );
    }
    view = raw.default_view as ViewType;
  }

  return { fields, default_view: view };
}

/**
 * 스키마 변경은 "필드 추가만 허용" — 기존 필드의 삭제/type 변경은 400.
 * (이미 저장된 항목들이 계속 렌더 가능해야 하므로.)
 */
export function assertSchemaAdditive(prev: CollectionSchema, next: CollectionSchema): void {
  const nextByKey = new Map(next.fields.map((f) => [f.key, f]));
  for (const prevField of prev.fields) {
    const nextField = nextByKey.get(prevField.key);
    if (!nextField) {
      bad(
        `스키마 수정은 필드 추가만 허용됩니다. 기존 필드 "${prevField.key}" 를 삭제할 수 없습니다.`,
        { existing_keys: prev.fields.map((f) => f.key) },
      );
    }
    if (nextField.type !== prevField.type) {
      bad(
        `기존 필드 "${prevField.key}" 의 type 은 변경할 수 없습니다 ` +
          `(현재 "${prevField.type}" → 요청 "${nextField.type}").`,
      );
    }
  }
}

/**
 * 아이템 data 검증: 스키마에 정의된 key 외의 key 는 400 (허용 key 목록 포함),
 * 스키마 key 가 일부 빠진 것은 허용. 통과 시 data 를 그대로 반환한다.
 */
export function validateItemData(
  input: unknown,
  schema: CollectionSchema,
  label = 'data',
): Record<string, unknown> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    bad(`${label} 는 스키마 key 를 가진 JSON 객체여야 합니다.`, {
      allowed_keys: schema.fields.map((f) => f.key),
    });
  }
  const data = input as Record<string, unknown>;
  const allowed = new Set(schema.fields.map((f) => f.key));
  const unknown = Object.keys(data).filter((k) => !allowed.has(k));
  if (unknown.length > 0) {
    bad(
      `${label} 에 스키마에 없는 key 가 있습니다: ${unknown.join(', ')}. ` +
        `허용 key: ${[...allowed].join(', ')}. 허용 key 만으로 요청을 수정해 재시도하세요.`,
      { unknown_keys: unknown, allowed_keys: [...allowed] },
    );
  }
  for (const field of schema.fields) {
    if (field.type !== 'link' && field.type !== 'image') continue;
    const value = data[field.key];
    if (value === undefined || value === null || value === '') continue;
    if (!isHttpUrl(value)) {
      bad(
        `${label}.${field.key} 는 ${field.type} 필드라 http(s) URL 만 허용됩니다 (받은 값: ${JSON.stringify(value).slice(0, 80)}). ` +
          `URL 이 없으면 이 key 를 빼거나 null 로 보내고, 설명은 text 필드에 넣어 재시도하세요.`,
        { field: field.key, allowed_schemes: ['http', 'https'] },
      );
    }
  }
  return data;
}

/** link/image 값은 http(s) URL 만 받는다 — javascript:, data: 같은 스킴이 화면의 href/src 로 가지 않게. */
function isHttpUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
