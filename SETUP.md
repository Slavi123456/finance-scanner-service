# finance-scanner-service: какво остава да направиш ръчно

Новите файлове (`src/`, `tests/`, `scripts/`, конфигурацията, `Dockerfile`, workflows) вече са създадени.
Съществуващите `package.json` и `tsconfig.json` **не са пипани**. Направи промените по-долу в тях.
Със същите промени кодът е проверен: typecheck, eslint и prettier минават без грешки, 15 от 15 теста минават, а `npm run build` и стартът на сървъра също работят.

---

## 1. Зависимости

```bash
cd finance-scanner-service

npm i cors jsonwebtoken multer sharp express-rate-limit swagger-ui-express \
      @asteasolutions/zod-to-openapi @langchain/core @langchain/aws

npm i -D prettier eslint-config-prettier @types/cors @types/jsonwebtoken @types/multer \
         @types/swagger-ui-express
```

`express`, `zod`, `dotenv`, `typescript`, `tsx`, `vitest`, `supertest`, `eslint`, `typescript-eslint`,
`@types/express`, `@types/node` и `@types/supertest` вече са в `package.json`.
Версиите, с които проверих: `@langchain/aws` 1.5.x, `@langchain/core` 1.5.x, `express-rate-limit` 8.x, `multer` 2.x, `sharp` 0.35.x.

---

## 2. `package.json`: смени тези полета

```jsonc
{
  "private": true,
  "type": "module", // беше "commonjs". Кодът е ESM (.js импорти, top-level await в eval.ts)
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc -p tsconfig.build.json",
    "start": "node dist/server.js",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write .",
    "format:check": "prettier . --check",
    "test": "vitest run",
    "test:unit": "vitest run tests/unit",
    "test:integration": "vitest run tests/integration",
    "test:watch": "vitest",
    "eval": "tsx scripts/eval.ts",
  },
}
```

Махни `"main": "index.js"`, защото такъв файл няма.

---

## 3. `tsconfig.json`: замени съдържанието

Сегашният е генерираният шаблон: `"types": []` (няма Node типове), `exactOptionalPropertyTypes: true`, без `include`.

```jsonc
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "target": "esnext",
    "lib": ["esnext"],
    "types": ["node"],
    "sourceMap": true,
    "noEmit": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": false,
    "strict": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "noUncheckedSideEffectImports": true,
    "moduleDetection": "force",
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
  },
  "include": ["src", "tests", "scripts", "vitest.config.ts"],
}
```

`tsconfig.build.json` (вече създаден) наследява този файл и компилира само `src` към `dist`.

---

## 4. Отклонения от ръководството `scanner-service-backend.md`

| Какво                   | Ръководството                     | Сега                                 | Защо                                                                         |
| ----------------------- | --------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------- |
| Порт                    | 3002                              | **3004**                             | 3002 е зает от transactions, а Vite proxy-то във finance-web сочи към 3004   |
| Docker образ            | `node:20-alpine`                  | `node:24-bookworm` / `bookworm-slim` | Същото като auth и transactions. `.nvmrc` е v24                              |
| `HEALTHCHECK`           | фиксиран порт 3002                | чете `PORT`                          | В compose услугата е на 3000, локално на 3004                                |
| `swagger.ts`            | `components` в `generateDocument` | `registry.registerComponent(...)`    | Новата zod-to-openapi (9.x) не приема `components` там (грешка в typecheck)  |
| `scan.controller.ts`    | метод `async scan()`              | arrow функция `scan: async () =>`    | eslint `unbound-method`: методът се подава "откъснат" на router-а            |
| `scan-limiter.ts`       | `import rateLimit from`           | `import { rateLimit } from`          | default импортът е остарял в express-rate-limit 8 (предупреждение при старт) |
| `.prettierrc`           | `.prettierrc`                     | `.prettierrc.json`                   | Същото име като в transactions                                               |
| `tests/fixtures/checks` | —                                 | празна папка с `README.txt`          | Там слагаш измислените чекове за `eval.ts`                                   |

Проверих и формата на снимката: `@langchain/aws` 1.5 приема `{ type: "image_url", image_url: { url: "data:image/jpeg;base64,..." } }` (функцията `extractImageInfo` в `dist/utils/message_inputs.js`).

---

## 5. Docker Compose (`finance-local/docker-compose.yml`)

Добави услугата. Порт 3000 вътре в контейнера, за да съвпадне с `nginx.conf` във finance-web (`scanner-service:3000`).

```yaml
scanner-service:
  image: slavi123456/scanner-service:latest # или: build: ../finance-scanner-service
  restart: unless-stopped
  environment:
    NODE_ENV: production
    PORT: 3000
    JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET:?задай JWT_ACCESS_SECRET в .env}
    CORS_ORIGIN: ${CORS_ORIGIN:-http://localhost:8080}
    AWS_REGION: ${AWS_REGION:-eu-central-1}
    AWS_PROFILE: finance-dev
    BEDROCK_MODEL_ID: ${BEDROCK_MODEL_ID:?задай BEDROCK_MODEL_ID в .env}
  volumes:
    # само за четене: контейнерът ползва твоя AWS профил, без ключове в образа.
    # На Windows HOME често не е зададено в compose, затова е USERPROFILE.
    - ${USERPROFILE}/.aws:/home/node/.aws:ro
  networks: [edge]
  healthcheck:
    test:
      [
        "CMD",
        "node",
        "-e",
        "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))",
      ]
    interval: 10s
    timeout: 3s
    retries: 5
    start_period: 15s
```

И в `finance-local/.env`: `BEDROCK_MODEL_ID=<ID от конзолата>`.

**За сигурността:** монтирането на `.aws` дава на контейнера **всички** профили от тази папка. По-добре е профилът `finance-dev` да е отделен потребител или роля, която може само `bedrock:InvokeModel` за един модел. В AWS (ECS или EC2) няма volume, а роля на задачата или инстанцията.

---

## 6. GitHub

- В repo-то на сканера добави secrets `DOCKERHUB_USERNAME` и `DOCKERHUB_TOKEN` (Settings → Secrets and variables → Actions).
- **Не** добавяй AWS ключове в GitHub. CI тестовете ползват фалшив модел, а smoke тестът на образа проверява само `/health`.

- Двата workflow файла са в `workflows-to-move/`, защото папката `.github/` не можеше да се запише отдалечено. Премести ги в `.github/workflows/` и изтрий празната папка.
