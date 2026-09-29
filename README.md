# get-bmc-notification-audience-api

API interna que monta as bases de contatos para as **notificações ativas de WhatsApp** dos eventos BMC da Stellantis Argentina. Ela cruza os inscritos e os membros do clube (Stellantis) com os opt-outs registrados na Blip.

## Requisitos

- Node.js 18 ou superior
- Credenciais da Stellantis e as router keys da Blip de cada marca
- Uma credencial OAuth do Google (tipo "Aplicativo da Web"), para o login. Localmente, dá para usar o [bypass de desenvolvimento](#rodar-localmente-sem-login-google)

## Como rodar

```bash
npm install
cp .env.example .env   # e preencha os valores
npm run dev            # sobe em http://localhost:3000 com reload automático
```

| Script | O que faz |
|---|---|
| `npm run dev` | Roda o `src/server.ts` com `tsx`, reiniciando a cada alteração |
| `npm run build` | Compila o TypeScript para `dist/` |
| `npm start` | Roda a versão compilada (`dist/server.js`) — é o comando de produção |

Para conferir se subiu: `GET http://localhost:3000/health` → `{ "status": "ok" }`.

## Variáveis de ambiente

A API não sobe se faltar alguma variável obrigatória; a mensagem de erro diz qual.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `PORT` | não (`3000`) | Porta HTTP |
| `NODE_ENV` | não | Use `development` localmente e `production` no deploy |
| `AUTH_DEV_BYPASS_EMAIL` | não | Desliga o login Google e trata toda requisição como vinda desse e-mail. **Só funciona com `NODE_ENV=development`** |
| `GOOGLE_CLIENT_ID` | sim\* | Client ID da credencial OAuth (`...apps.googleusercontent.com`). Os ID tokens precisam ter sido emitidos para esse Client ID |
| `GOOGLE_ALLOWED_DOMAIN` | sim\* | Domínio do Google Workspace aceito no login, sem `@` |
| `CORS_ORIGINS` | não | Origens autorizadas a chamar a API pelo navegador, separadas por vírgula (ex.: `http://localhost:5173`). Vazia: nenhuma |
| `LOG_LEVEL` | não (`info`) | `fatal`, `error`, `warn`, `info`, `debug`, `trace` ou `silent` |
| `LOG_FILE` | não (`logs/api.log`) | Arquivo de log (a pasta é criada automaticamente) |
| `LOG_BODY_MAX_LENGTH` | não (`5000`) | Tamanho máximo, em caracteres, dos bodies registrados com `LOG_LEVEL=debug` |
| `STELLANTIS_BASE_URL` / `STELLANTIS_AUTH_KEY` | sim | Acesso à API da Stellantis |
| `BLIP_BASE_URL` | sim | URL da API da Blip |
| `BLIP_<MARCA>_ROUTER_KEY` | sim | Router key da Blip de cada marca: `FIAT`, `JEEP`, `RAM`, `PEUGEOT`, `CITROEN`, `DS`, `LEAPMOTOR` |

\* Não obrigatórias quando o bypass de desenvolvimento está ativo.

## Rodar localmente sem login Google

No `.env`:
```env
NODE_ENV=development
AUTH_DEV_BYPASS_EMAIL=seu.email@empresa.com.br
```

A API mostra um aviso ao subir, e as rotas passam a responder sem o header `Authorization`. Com qualquer outro `NODE_ENV` (inclusive sem ele), a variável é ignorada e o login volta a ser exigido.

## Autenticação

Toda rota, exceto `/health`, exige um **ID token do Google** no header:
```
Authorization: Bearer <ID token>
```

O hook `hooks/googleAuth.ts` valida a assinatura, a expiração (o token dura 1 hora) e o `audience` (`GOOGLE_CLIENT_ID`), e só aceita contas verificadas do Google Workspace cujo `hd` seja o `GOOGLE_ALLOWED_DOMAIN`. O e-mail do usuário fica em `request.user` e em todas as linhas de log da requisição.

O CORS (`@fastify/cors`) libera `GET` e `POST` com os headers `Authorization` e `Content-Type` para as origens de `CORS_ORIGINS`. O hook de login roda depois do CORS, então as respostas 401/403 também levam os headers CORS.

## Endpoints

Respostas de sucesso seguem sempre o formato `{ "length": <n>, "data": [ ... ] }`.

### `GET /health`

Sem autenticação. Retorna `{ "status": "ok" }`.

### `GET /audience-available-dates`

Datas distintas em que o evento tem inscritos, ordenadas.

| Param | Obrigatório | Formato |
|---|---|---|
| `eventId` | sim | inteiro positivo |

```json
{
  "length": 1,
  "data": [{ "isoDate": "2026-09-29T22:00:00.000Z", "formattedDate": "29/09/2026" }]
}
```

`isoDate` é o `fecha` da Stellantis, e é o valor aceito no `isoDate` do `/audience`. `formattedDate` é a parte da data em UTC, no formato `dd/mm/yyyy`.

### `GET /audience`

Monta a base de contatos. O `notificationType` define a regra e os parâmetros exigidos; parâmetros que o tipo não declara são ignorados.

| `notificationType` | Regra | Obrigatórios | Opcionais |
|---|---|---|---|
| `confirmacion` | Inscritos no evento na data `isoDate` | `eventId`, `isoDate` | — |
| `beneficio` | Inscritos no evento na data `isoDate`, menos os opt-outs da marca na Blip | `eventId`, `isoDate`, `brand` | — |
| `convocatoria` | Membros do clube da marca (filtrados por `provinces`, se houver), menos os opt-outs da marca e menos os inscritos no evento na data `isoDate` | `eventId`, `isoDate`, `brand` | `provinces` |

| Param | Formato |
|---|---|
| `notificationType` | `confirmacion`, `beneficio` ou `convocatoria` |
| `eventId` | inteiro positivo |
| `isoDate` | ISO 8601 em UTC (ex.: `2026-09-29T22:00:00.000Z`). Comparado com o `fecha` pelo timestamp |
| `brand` | um dos valores de `BRANDS`: `Ram`, `Jeep`, `Fiat`, `Peugeot`, `Citroën`, `DS Automobiles`. Comparado sem diferenciar maiúsculas, acentos e espaços |
| `provinces` | repetido para vários valores (`provinces=Mendoza&provinces=San%20Luis`). Vírgula não separa valores. Sem o parâmetro (ou vazio), não há filtro por província |

```json
{
  "length": 1,
  "data": [{ "name": "Ana Pérez", "phone": "+5491165633136" }]
}
```

- `name`: `nombre` + `apellido` (só um deles, se forem iguais), com a inicial de cada palavra em maiúscula.
- `phone`: `+549` + o número, só dígitos.
- Contatos sem telefone (ou com `--`) são descartados, e telefones repetidos aparecem uma vez só.

Os opt-outs vêm do tracking "Opt out Notificaciones Activas BMC" da Blip, nos últimos 186 dias (o intervalo máximo da Blip).

Nos tipos que aplicam filtros, a resposta também traz `excluded`, com os contatos removidos da base agrupados por motivo, cada um no formato `{ length, data }`:
- `optOut` (`beneficio` e `convocatoria`): em opt-out na marca.
- `subscribed` (`convocatoria`): membros já inscritos no evento na data.

O opt-out é verificado primeiro, então cada contato aparece em um único motivo. O `confirmacion` não traz o campo.

### `POST /audience`

Para os tipos em que a base vem de um arquivo do usuário. O `notificationType` vai no body JSON. Hoje só o `lanzamiento`:

| `notificationType` | Regra | Obrigatórios |
|---|---|---|
| `lanzamiento` | Telefones da coluna `UserId` do relatório da Blip, menos inválidos, duplicatas e opt-outs da marca | `brand`, `userIds` |

```json
{ "notificationType": "lanzamiento", "brand": "Fiat", "userIds": ["554812345678@wa.gw.msging.net", "..."] }
```

- O front faz o parse do CSV (separado por `|`, colunas `DataHora|Data|BotId|UserId|Category|Action|Extras`) e envia só os valores brutos da coluna `UserId`. O recorte do relatório (evento + 90 dias) já vem feito.
- `userIds`: de 1 a `MAX_USER_IDS` (200.000) strings. O body da rota aceita até 10 MB (`AUDIENCE_BODY_LIMIT` em `routes/audience.ts`), acima do 1 MB padrão do Fastify.
- `phone`: `getPhoneFromUserId` (`helpers/blipHelper.ts`) remove o `@wa.gw.msging.net` e põe `+` na frente, sem acrescentar `549`: o número já vem com o código do país. Aceita só de 8 a 15 dígitos.
- A resposta tem o formato do `GET`, mas os contatos são só `{ phone }`, sem nome. O `excluded` sempre traz:
  - `invalid`: `{ userId }` como foi enviado, para valores vazios, de outro canal ou sem só dígitos;
  - `duplicate`: `{ phone }` para cada repetição (a primeira ocorrência fica em `data` ou `optOut`);
  - `optOut`: `{ phone }` em opt-out na marca.
- A ordem é inválido → duplicata → opt-out, e cada item de `userIds` cai em um único lugar, então as contagens somam o total enviado.

### Erros

Todos seguem o formato padrão do Fastify:
```json
{ "statusCode": 400, "code": "INVALID_QUERY_PARAMS", "error": "Bad Request", "message": "Invalid query params: 'eventId' is mandatory; 'brand' is mandatory." }
```

| `statusCode` | `code` | Quando |
|---|---|---|
| 400 | `INVALID_QUERY_PARAMS` | Query inválida. O `message` lista um problema por parâmetro, separados por `;` |
| 400 | `INVALID_BODY` | Body inválido no `POST /audience`. Mesmo formato; em listas, só o primeiro item com problema (ex.: `'userIds.3' must be a string`) |
| 400 / 413 / 415 | `FST_ERR_CTP_*` | Do próprio Fastify: JSON inválido (400), body acima de 10 MB (413) ou sem `Content-Type: application/json` (415) |
| 401 | `UNAUTHORIZED` | Token ausente, inválido ou expirado |
| 403 | `FORBIDDEN` | Conta fora do `GOOGLE_ALLOWED_DOMAIN` |
| 500 | — | Falha na Stellantis ou na Blip, ou erro interno (detalhes no log) |

## Estrutura

```
src/
├── server.ts          # sobe o servidor
├── app.ts             # monta o Fastify: CORS, login, log de respostas e rotas
├── config.ts          # lê e valida as variáveis de ambiente
├── logger.ts          # logger (pino): terminal + arquivo
├── hooks/             # googleAuth: valida o ID token do Google
├── routes/            # só a ligação HTTP: path → controller → { length, data }
├── controllers/       # valida a query (ou o body) e escolhe o service pelo notificationType
├── schemas/           # schemas Zod dos query params e do body
├── services/          # regras de negócio (montar e filtrar a audiência, opt-outs)
├── clients/           # chamadas HTTP à Stellantis e à Blip
├── helpers/           # formatação (nome, telefone, datas), erros HTTP, chaves por marca
└── types/             # tipos compartilhados
```

Uma requisição passa por: `hooks/googleAuth` → `routes` → `controllers` (validação com `schemas`) → `services` → `clients`.

## Como estender

**Novo tipo de notificação:**
1. Em `schemas/audienceSchemas.ts`, adicione um `z.object` com o novo `notificationType` ao `audienceQuerySchema` (e o nome em `NOTIFICATION_TYPES`). Se a base vier no body, como o `lanzamiento`, use o `audienceBodySchema` (e `BODY_NOTIFICATION_TYPES`).
2. Em `controllers/audienceController.ts`, adicione o `case` chamando o service (`getAudienceController` para o `GET`, `postAudienceController` para o `POST`). Um motivo de exclusão novo entra em `ExclusionReason` (`types/audience.ts`).
3. Em `services/audienceService.ts`, implemente a regra.
4. Documente o tipo na seção [Endpoints](#endpoints) deste README.

**Nova marca:**
1. Adicione o nome em `BRANDS` (`types/audience.ts`).
2. Adicione a router key em `config.ts` e no `.env.example`.
3. Adicione o `case` em `getAuthKeyByBrand` (`helpers/blipHelper.ts`). O valor comparado passa pelo `normalizeToUpperCase`, então fica em maiúsculas, sem acentos e sem espaços (ex.: `"DSAUTOMOBILES"`).

## Logs

Cada linha é um JSON, gravado no terminal e em `LOG_FILE`:
- **`info`:** toda requisição recebida (com o e-mail do usuário logado), o status e o tempo de resposta, e cada chamada à Stellantis/Blip.
- **`error`:** falhas nas chamadas externas, com o body da resposta de erro.
- **`debug`:** também os bodies das respostas da API e das APIs externas, truncados em `LOG_BODY_MAX_LENGTH`. Eles contêm nomes e telefones, então evite `debug` em produção.

Headers e chaves de autenticação nunca são registrados. O arquivo não é rotacionado; em servidores com disco temporário (ex.: Cloud Run), use os logs do terminal, que vão para o serviço de logs da plataforma.