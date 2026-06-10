# CLAUDE.md

Hermes 백엔드 — NestJS + Prisma + Supabase(Postgres). 자세한 셋업/구조는 [README.md](README.md) 참고.

## API 문서 동기화 규칙 (필수)

**API(엔드포인트)를 추가·변경·삭제하면 반드시 같은 작업에서 [`docs/API.md`](docs/API.md) 를 갱신한다.**

- 새 도메인 모듈(`src/<domain>/`)을 만들거나 컨트롤러의 라우트/DTO 를 바꾸면, 코드와 **같은 커밋**에서 `docs/API.md` 를 동일한 형식으로 업데이트한다.
- 갱신 항목과 출처는 `docs/API.md` 맨 아래 [문서 유지보수 규칙](docs/API.md#문서-유지보수-규칙) 의 체크리스트를 따른다.
  - 경로/메서드/인증: `*.controller.ts`
  - 필드·검증·필수여부: `dto/*.ts` (`class-validator` 데코레이터)
  - 기본값·부가 동작: `*.service.ts`
  - 저장 스키마: `prisma/schema.prisma`
- 요약 표(엔드포인트 목록)와 도메인 섹션 둘 다 갱신할 것.

## 모듈 추가 패턴

`items` 모듈이 모든 스킬 모듈의 레퍼런스 템플릿이다. 새 모듈은 `src/items/` 를 복제해 모델명/DTO/필터만 바꾸고, `src/app.module.ts` 의 `imports` 에 등록한다. 자세한 절차는 README 의 "새 스킬 모듈 추가하는 법" 참고.
