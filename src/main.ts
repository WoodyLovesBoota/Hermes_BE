import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 전역 검증 파이프: DTO에 없는 필드는 제거(whitelist),
  // 정의되지 않은 필드가 오면 에러(forbidNonWhitelisted),
  // 타입 변환 활성화(transform).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // 전역 예외 필터: 모든 에러 응답 포맷 통일.
  app.useGlobalFilters(new HttpExceptionFilter());

  // Swagger(OpenAPI) 문서 — /docs 에 노출.
  // x-api-key 헤더를 UI에서 입력할 수 있도록 ApiKey 보안 스킴 등록.
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Hermes API')
    .setDescription(
      'Hermes 에이전트 스킬 데이터의 단일 진실 공급원 API. ' +
        '모든 도메인 엔드포인트는 x-api-key 헤더 인증이 필요합니다 (health 제외).',
    )
    .setVersion('0.1.0')
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'x-api-key')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = process.env.PORT ?? 3000;
  // 기본은 루프백만 — 에이전트(Hermes)와 웹(Next Route Handler)이 같은 맥에서 부른다.
  // 다른 기기에서 직접 붙어야 할 때만 HOST 를 넓힌다.
  const host = process.env.HOST ?? '127.0.0.1';
  await app.listen(port, host);

  console.log(`🚀 Hermes API: http://${host}:${port}  (Swagger: /docs)`);
}

void bootstrap();
