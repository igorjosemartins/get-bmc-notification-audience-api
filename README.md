# get-bmc-notification-audience-api

API interna que monta as bases de contatos para as **notificações ativas de WhatsApp** dos eventos BMC da Stellantis Argentina. Ela cruza os inscritos e os membros do clube (Stellantis) com os opt-outs registrados na Blip.

## Requisitos

- Node.js 18 ou superior
- Credenciais da Stellantis e as router keys da Blip de cada marca
- Para o login, pelo menos uma das duas formas (ver [Autenticação](#autenticação)):
  - uma credencial OAuth do Google (tipo "Aplicativo da Web");
  - o hash da senha compartilhada do [login com senha](#login-com-e-mail-e-senha).

  Localmente, dá para usar o [bypass de desenvolvimento](#rodar-localmente-sem-login).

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
| `npm run hash-password` | Gera uma senha compartilhada aleatória para o login com senha e imprime a senha (uma única vez), o `PASSWORD_LOGIN_HASH` dela e um `SESSION_TOKEN_SECRET` novo para o `.env` |

Para conferir se subiu: `GET http://localhost:3000/health` → `{ "status": "ok" }`.

## Variáveis de ambiente

A API não sobe se faltar alguma variável obrigatória; a mensagem de erro diz qual.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `PORT` | não (`3000`) | Porta HTTP |
| `NODE_ENV` | não | Use `development` localmente e `production` no deploy |
| `AUTH_DEV_BYPASS_EMAIL` | não | Desliga o login e trata toda requisição como vinda desse e-mail. **Só funciona com `NODE_ENV=development`** |
| `GOOGLE_CLIENT_ID` | sim\* | Client ID da credencial OAuth (`...apps.googleusercontent.com`). Os ID tokens precisam ter sido emitidos para esse Client ID. Vazio: login Google desligado |
| `GOOGLE_ALLOWED_DOMAIN` | sim\* | Domínio do Google Workspace aceito no login, sem `@` |
| `PASSWORD_LOGIN_ENABLED` | não (`false`) | `true` liga o login com senha; aí as variáveis `GOOGLE_*` deixam de ser obrigatórias e as três abaixo passam a ser. Só o valor exato `true` liga; qualquer outro (inclusive vazio, `TRUE` ou `1`) deixa desligado |
| `PASSWORD_LOGIN_HASH` | sim\*\* | Hash da senha compartilhada, gerado por `npm run hash-password` (formato `scrypt:<salt>:<hash>`; a API não sobe com outro formato). Nunca coloque a senha em si |
| `PASSWORD_LOGIN_EMAIL_DOMAIN` | sim\*\* | Domínio dos e-mails aceitos no login com senha, sem `@` (ex.: `digitalbot.com.br`) |
| `SESSION_TOKEN_SECRET` | sim\*\* | Segredo (mín. 32 caracteres) que assina os tokens de sessão do login com senha. Gerado pelo `npm run hash-password`. Trocá-lo derruba todas as sessões abertas |
| `TRUST_PROXY_HOPS` | não (`0`) | Quantos proxies ficam na frente da API (ex.: `1` no Cloud Run), para o limite de tentativas de login enxergar o IP real. Com `0`, usa o IP da conexão. Não ponha um valor maior que o real, senão o IP pode ser forjado pelo `X-Forwarded-For` |
| `CORS_ORIGINS` | não | Origens autorizadas a chamar a API pelo navegador, separadas por vírgula (ex.: `http://localhost:5173`). Vazia: nenhuma |
| `LOG_LEVEL` | não (`info`) | `fatal`, `error`, `warn`, `info`, `debug`, `trace` ou `silent` |
| `LOG_FILE` | não (`logs/api.log`) | Arquivo de log (a pasta é criada automaticamente) |
| `LOG_BODY_MAX_LENGTH` | não (`5000`) | Tamanho máximo, em caracteres, dos bodies registrados com `LOG_LEVEL=debug` |
| `STELLANTIS_BASE_URL` / `STELLANTIS_AUTH_KEY` | sim | Acesso à API da Stellantis |
| `OPT_OUT_BASE_URL` | sim | URL da API de opt-out (ligada a um banco), a fonte atual dos opt-outs. Não usa autenticação |
| `REDIRECT_LINK_BASE_URL` | sim | URL da API do redirect link (cliques nos links enviados nas notificações, usada pelo `reenganche`). Não usa autenticação |
| `BLIP_BASE_URL` | sim | URL da API da Blip |
| `BLIP_<MARCA>_ROUTER_KEY` | sim | Router key da Blip de cada marca: `FIAT`, `JEEP`, `RAM`, `PEUGEOT`, `CITROEN`, `DS`, `LEAPMOTOR` |

\* Não obrigatórias quando o login com senha ou o bypass de desenvolvimento está ativo.
\*\* Obrigatórias quando `PASSWORD_LOGIN_ENABLED=true`.

## Rodar localmente sem login

No `.env`:
```env
NODE_ENV=development
AUTH_DEV_BYPASS_EMAIL=seu.email@empresa.com.br
```

A API mostra um aviso ao subir, e as rotas passam a responder sem o header `Authorization`. Com qualquer outro `NODE_ENV` (inclusive sem ele), a variável é ignorada e o login volta a ser exigido.

## Autenticação

Toda rota, exceto `/health` e `/auth/login`, exige um token no header:
```
Authorization: Bearer <token>
```

O token pode vir de duas formas de login, que podem ficar ligadas ao mesmo tempo:

| Login | Token | Validade | Liga/desliga |
|---|---|---|---|
| Google | ID token do Google | 1 hora | `GOOGLE_CLIENT_ID` preenchido/vazio |
| E-mail + senha compartilhada | Token de sessão da própria API (`POST /auth/login`) | 8 horas | `PASSWORD_LOGIN_ENABLED` `true`/`false` |

O hook `hooks/auth.ts` (`authenticate`) identifica o tipo do token e valida:
- **Google:** assinatura, expiração e `audience` (`GOOGLE_CLIENT_ID`), e só aceita contas verificadas do Google Workspace cujo `hd` seja o `GOOGLE_ALLOWED_DOMAIN`.
- **Sessão do login com senha:** assinatura (HMAC com o `SESSION_TOKEN_SECRET`), expiração e o domínio do e-mail.

O e-mail do usuário e a forma de login ficam em `request.user` e em todas as linhas de log da requisição (`user` e `auth`: `google`, `password` ou `devBypass`).

O CORS (`@fastify/cors`) libera `GET` e `POST` com os headers `Authorization` e `Content-Type` para as origens de `CORS_ORIGINS`, e expõe o `Retry-After` (usado no 429 do login). O hook de login roda depois do CORS, então as respostas 401/403 também levam os headers CORS.

### Login com e-mail e senha

Criado para quando o login Google não estiver disponível. O colaborador informa **o próprio e-mail da empresa** e uma **senha fixa compartilhada**, repassada só a alguns colaboradores internos. O e-mail não é conferido com nenhuma conta (quem tem a senha pode digitar qualquer e-mail do domínio), mas fica nos logs para rastrear quem gerou cada base.

Para ligar:
1. Rode `npm run hash-password`. Ele gera uma senha aleatória de 20 caracteres (letras e números, sem os fáceis de confundir, como `0`/`O` e `1`/`l`) e imprime a senha, o `PASSWORD_LOGIN_HASH` e o `SESSION_TOKEN_SECRET`. Copie as duas variáveis para o `.env` do servidor e repasse a senha aos colaboradores por um canal seguro: ela não fica salva em lugar nenhum, e a API só guarda o hash. Se a senha se perder, gere outra.
2. No `.env`, ponha `PASSWORD_LOGIN_ENABLED=true` e preencha `PASSWORD_LOGIN_EMAIL_DOMAIN` (ex.: `digitalbot.com.br`) e, atrás de proxy, `TRUST_PROXY_HOPS`. Com o login com senha ligado, `GOOGLE_CLIENT_ID` e `GOOGLE_ALLOWED_DOMAIN` podem ficar vazias (o login Google fica desligado).
3. Se faltar alguma variável, a API não sobe e diz qual.
4. No front, ligue `VITE_PASSWORD_LOGIN_ENABLED=true` (e, se o Google estiver fora, `VITE_GOOGLE_LOGIN_ENABLED=false`).

Segurança:
- **Senha:** a API guarda só o hash (scrypt), nunca a senha, e compara em tempo constante.
- **Tentativas:** 5 senhas erradas por IP em 15 minutos bloqueiam esse IP até o fim da janela (429 com `Retry-After`). O contador fica em memória: zera ao reiniciar a API, e com várias instâncias cada uma conta separado.
- **Token:** JWT HS256 assinado com o `SESSION_TOKEN_SECRET`, com `iss: "bmc-audience-api"`, `email`, `auth: "password"` e `exp`. Não é renovado: depois de 8 horas, a senha é pedida de novo.
- **Trocar a senha:** rode `npm run hash-password` de novo (gera outra senha aleatória) e substitua o `PASSWORD_LOGIN_HASH`. Sessões já abertas continuam valendo até expirar; para derrubar todas, troque também o `SESSION_TOKEN_SECRET`.
- **Desligar:** `PASSWORD_LOGIN_ENABLED=false` (aí as variáveis do Google voltam a ser obrigatórias). O `POST /auth/login` passa a responder 401, e os tokens já emitidos deixam de ser aceitos.
- **Logs:** login certo (`info`) e errado ou bloqueado (`warn`) são registrados com e-mail e IP. A senha e o token nunca aparecem no log, nem com `LOG_LEVEL=debug`.
- **HTTPS:** a senha trafega no body do `POST /auth/login`, então a API precisa estar atrás de HTTPS em produção.

## Endpoints

Respostas de sucesso seguem sempre o formato `{ "length": <n>, "data": [ ... ] }`.

### `GET /health`

Sem autenticação. Retorna `{ "status": "ok" }`.

### `POST /auth/login`

Sem autenticação. Login com e-mail e senha compartilhada; só funciona com `PASSWORD_LOGIN_ENABLED=true`. Diferente das outras rotas, a resposta não é uma lista.

```json
{ "email": "fulano@digitalbot.com.br", "password": "<senha compartilhada>" }
```
```json
{ "token": "<token de sessão>", "expiresAt": "2026-10-15T01:16:32.000Z", "user": { "email": "fulano@digitalbot.com.br" } }
```

- `email`: espaços nas pontas são removidos e tudo vira minúsculas. Precisa ser um e-mail válido do `PASSWORD_LOGIN_EMAIL_DOMAIN`; senão, 400 `INVALID_BODY`.
- Senha errada: 401 `INVALID_CREDENTIALS`. A partir da 6ª senha errada do mesmo IP em 15 minutos: 429 `TOO_MANY_ATTEMPTS` com o header `Retry-After` (segundos), mesmo que a senha esteja certa.
- O `token` vai no `Authorization: Bearer` das outras rotas, como o ID token do Google.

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
| `brand` | um dos valores de `BRANDS`: `Ram`, `Jeep`, `Fiat`, `Peugeot`, `Citroën`, `DS Automobiles`, `Leapmotor`. Comparado sem diferenciar maiúsculas, acentos e espaços |
| `provinces` | repetido para vários valores (`provinces=Mendoza&provinces=San%20Luis`). Vírgula não separa valores. Sem o parâmetro (ou vazio), não há filtro por província |

```json
{
  "length": 1,
  "data": [{ "name": "Ana Pérez", "phone": "5491165633136" }]
}
```

- `name`: `nombre` + `apellido` (só um deles, se forem iguais), com a inicial de cada palavra em maiúscula.
- `phone`: `549` + o número, só dígitos, **sem `+`** (o `+` entra só no CSV gerado pelo front).
- Contatos sem telefone (ou com `--`) são descartados, e telefones repetidos aparecem uma vez só.

Os opt-outs vêm do tracking "Opt out Notificaciones Activas BMC" da Blip, nos últimos 188 dias (de hoje − 187 até hoje, datas inclusivas). A Blip diz que o máximo é 186 dias, mas na prática aceita `endDate − startDate` de até 187 e recusa 188 ("Interval too long to process"), então essa é a maior janela possível numa consulta.

Nos tipos que aplicam filtros, a resposta também traz `excluded`, com os contatos removidos da base agrupados por motivo, cada um no formato `{ length, data }`:
- `optOut` (`beneficio` e `convocatoria`): em opt-out na marca.
- `subscribed` (`convocatoria`): membros já inscritos no evento na data.
- `notInBase` (`reenganche`, no `POST`): clicaram no link do redirect, mas não estão na base enviada. Só `{ phone }`.

O opt-out é verificado primeiro, então cada contato aparece em um único motivo. O `confirmacion` não traz o campo.

### `POST /audience`

Para os tipos em que a base vem de um arquivo do usuário. O `notificationType` vai no body JSON:

| `notificationType` | Regra | Obrigatórios |
|---|---|---|
| `lanzamiento` | Telefones da coluna `UserId` do relatório da Blip, menos inválidos, duplicatas e opt-outs da marca | `brand`, `userIds` |
| `reenganche` | Contatos da base da convocatoria que clicaram no link do redirect, menos os inscritos no evento na data | `eventId`, `isoDate`, `hashId`, `contacts` |

```json
{ "notificationType": "lanzamiento", "brand": "Fiat", "userIds": ["554812345678@wa.gw.msging.net", "..."] }
```

- O front faz o parse do CSV (separado por `|`, colunas `DataHora|Data|BotId|UserId|Category|Action|Extras`) e envia só os valores brutos da coluna `UserId`. O recorte do relatório (evento + 90 dias) já vem feito.
- `userIds`: de 1 a `MAX_USER_IDS` (200.000) strings. O body da rota aceita até 20 MB (`AUDIENCE_BODY_LIMIT` em `routes/audience.ts`), acima do 1 MB padrão do Fastify.
- `phone`: `getPhoneFromUserId` (`helpers/blipHelper.ts`) remove o `@wa.gw.msging.net` e limpa o número (só dígitos), sem acrescentar `549`: o número já vem com o código do país. Aceita só de 8 a 15 dígitos.
- A resposta tem o formato do `GET`, mas os contatos são só `{ phone }`, sem nome.
- Valores inválidos (vazios, de outro canal ou sem só dígitos) e telefones repetidos são descartados em silêncio. O `excluded` traz só `optOut`, com os telefones em opt-out na marca.

#### `reenganche`

Reengaja quem recebeu a NA de convocatoria e clicou no link de inscrição (o "redirect link"), mas não se inscreveu no evento.

```json
{
  "notificationType": "reenganche",
  "eventId": 1234,
  "isoDate": "2026-09-29T22:00:00.000Z",
  "hashId": "5ce71d7a8606",
  "contacts": [{ "name": "Juan Pérez", "phone": "5491112345678" }]
}
```

- `contacts`: a base da convocatoria do evento, de 1 a `MAX_CONTACTS` (200.000) itens `{ name, phone }`. O front lê o CSV que ele mesmo gerou na convocatoria (colunas `phone` e `1`) e envia só os contatos com telefone e sem repetidos.
- `eventId`: número inteiro positivo (no body é número, não string). `isoDate`: o mesmo formato do `GET`.
- `hashId`: o código final do link do redirect (`https://redirect-api.digitalbot.com.br/<hashId>`), só letras, números, `-` e `_`. O front recebe o link inteiro e extrai o hash.
- Cliques: `GET /counts/{hashId}` da API do redirect link (`REDIRECT_LINK_BASE_URL`, `clients/redirectLinkClient.ts`, `services/redirectLinkService.ts`). Só `phones.counts[].phone` é usado; a quantidade de cliques não importa. Um hash inexistente também responde 200, sem telefones, e a base sai vazia.
- Telefones (cliques e base): `toAudiencePhone` (`helpers/redirectLinkHelper.ts`) deixa tudo no formato dos inscritos. Tudo é limpo (só dígitos); os que já estão em `549` + 10 dígitos ficam como estão; os outros argentinos (`54…`) passam pelo `formatPhone` (`549…`); os de outros países (ex.: `55…`) ficam como estão. Fora de 8 a 15 dígitos, descartados.
- Regra: ficam os contatos da base cujo telefone clicou; deles, saem os inscritos no evento na data. Não exclui opt-out: a convocatoria já excluiu.
- A resposta tem nome (`{ name, phone }`, o nome vem da base enviada). O `excluded` traz `subscribed` (inscritos no evento na data) e `notInBase` (clicaram, mas não estão na base enviada, ex.: receberam o link encaminhado, fora da NA; só `{ phone }`, sem nome). Telefones inválidos e repetidos, e os contatos da base que não clicaram, são descartados em silêncio.

### Opt-outs: fonte atual e fontes específicas

Os opt-outs são lidos em duas camadas, para a fonte poder mudar sem perder as outras. A fonte atual é a **API de opt-out** (ligada a um banco, `OPT_OUT_BASE_URL`), que não tem o limite de ~188 dias da Blip. O tracking da Blip continua registrando e tem as suas rotas:

| Camada | Arquivo | Funções | Rotas |
|---|---|---|---|
| Neutra (fonte atual) | `services/optOutService.ts` | `getOptOutPhones`, `getAllOptOutPhones` | `GET /opt-out`, `GET /opt-out/all` |
| API de opt-out | `services/optOutApiService.ts` (client: `clients/optOutClient.ts`) | `getOptOutApiPhones`, `getAllOptOutApiPhones`, `addOptOutApiPhone` | — (lida pelas rotas neutras) |
| Blip | `services/blipService.ts` | `getBlipOptOutPhones`, `getAllBlipOptOutPhones` | `GET /opt-out/blip`, `GET /opt-out/blip/all` |

- O `/audience` (`beneficio`, `convocatoria`, `lanzamiento`; o `reenganche` não filtra opt-out) usa só a camada neutra, que hoje lê a API de opt-out. Trocar a fonte é mudar `optOutService.ts`.
- A API de opt-out separa os opt-outs por **frente** (`CC`, `BMC` e `SC`). Esta ferramenta só usa a **BMC**: os opt-outs das outras frentes não importam. Ela é consultada com `GET /OptOut?front=BMC` (todas as marcas) ou `GET /OptOut?front=BMC&brand=Fiat` (sem `front`, a API devolveria todas as frentes), e responde `{ <marca>: { <frente>: { length, data: ["<DDI><número>"] } } }`; o client lê só a chave `BMC` de cada marca (`OPT_OUT_FRONT` em `types/optOut.ts`). Se a resposta vier em outro formato, a chamada falha (500) em vez de devolver uma lista vazia, que deixaria quem pediu opt-out na base. Ela **pagina** os telefones de cada marca: o `length` da frente é o total, mas a lista traz só uma página (50 por padrão; `pageSize` vai até 100; `page` começa em 1). O `clients/optOutClient.ts` busca todas as páginas com `pageSize=100` e junta tudo; sem isso, só os primeiros 50 de cada marca seriam vistos. A marca vai para a API com o nome que ela usa (`toApiBrand`): **sem acento** (`Citroën` → `Citroen`) e `DS Automobiles` → `DS` (ela recusa `DS Automobiles` com 400), tanto no `?brand=` quanto no body do `POST`; as chaves que ela devolve (`Citroën`, `DS`) são comparadas com esse nome sem diferenciar maiúsculas, acentos e espaços. Os telefones podem vir com ou sem `+`: são limpos por `cleanPhone` (`helpers/phoneHelper.ts`, só dígitos, 8 a 15) sem mexer no código do país; os inválidos são descartados com um `warn` no log. No `POST /OptOut` (`{ brand, front: "BMC", phoneNumber }`; o `front` é obrigatório) também vão sem `+`.
- Para levar os opt-outs da Blip para a API de opt-out, use o [`POST /opt-out/migrate`](#post-opt-outmigrate).
- Cada fonte nova ganha o seu service (`get<Fonte>OptOutPhones`, `getAll<Fonte>OptOutPhones`) e, se precisar, as suas rotas e controllers em `controllers/optOutController.ts`.

### `GET /opt-out` e `GET /opt-out/blip`

Telefones em opt-out na marca: lista de strings só com dígitos (sem `+`), cada telefone uma vez só, na ordem em que a fonte devolve. `/opt-out` usa a fonte atual (a API de opt-out); `/opt-out/blip`, sempre o tracking da Blip (onde quem pediu opt-out mais de uma vez tem vários trackings).

| Param | Obrigatório | Formato |
|---|---|---|
| `brand` | sim | mesmo do `/audience` |

```json
{ "length": 2, "data": ["5491165633136", "5492614455667"] }
```

### `GET /opt-out/all` e `GET /opt-out/blip/all`

Sem parâmetros. Cada marca vem no mesmo formato do `/opt-out`; o `length` da raiz é o número de marcas.
- `/opt-out/all` (fonte atual): uma única chamada `GET /OptOut`, sem `brand`. Traz todas as marcas de `BRANDS` (vazias quando a API não tem nenhum opt-out BMC delas) e qualquer outra marca que a API devolver.
- `/opt-out/blip/all`: as marcas com chave da Blip ativa (`BLIP_BRANDS` em `helpers/blipHelper.ts`: Fiat, Jeep, Ram, Peugeot e Citroën), buscadas em paralelo. Se a Blip falhar em qualquer marca, a rota toda responde 500.

```json
{
  "length": 5,
  "data": {
    "Fiat":    { "length": 2, "data": ["5491165633136", "5492614455667"] },
    "Jeep":    { "length": 0, "data": [] },
    "Ram":     { "length": 0, "data": [] },
    "Peugeot": { "length": 0, "data": [] },
    "Citroën": { "length": 0, "data": [] }
  }
}
```

Ao ativar a chave de uma marca nova em `getAuthKeyByBrand`, adicione-a também em `BLIP_BRANDS`.

### `POST /opt-out/migrate`

Copia os opt-outs do tracking da Blip (últimos 188 dias) para a API de opt-out, com um `POST /OptOut` (`{ "brand", "front": "BMC", "phoneNumber" }`) por telefone, e compara só com os opt-outs BMC que já existem. Não recebe body: só o `brand` opcional na query.

| Param | Obrigatório | Formato |
|---|---|---|
| `brand` | não | uma marca com chave da Blip ativa (`BLIP_BRANDS`: Fiat, Jeep, Ram, Peugeot, Citroën). Sem ele, migra todas, uma depois da outra |

```
POST /opt-out/migrate?brand=Fiat
POST /opt-out/migrate
```
```json
{
  "length": 1,
  "data": {
    "Fiat": {
      "blip": 8,
      "migrated": ["5519988641964", "..."],
      "alreadyMigrated": 1,
      "invalid": [],
      "failed": [{ "phone": "5531983382088", "error": "Request failed: POST /OptOut -> 500 Internal Server Error" }]
    }
  }
}
```

- `blip`: telefones em opt-out na Blip; `migrated`: enviados agora; `alreadyMigrated`: já estavam na API de opt-out e não foram reenviados; `invalid`: telefones inválidos (não enviados); `failed`: o `POST` falhou.
- **Pode rodar de novo:** antes de enviar, a migração consulta a API de opt-out e pula quem já existe. Uma segunda rodada só envia o que faltou, inclusive o que falhou antes, sem duplicar.
- Os telefones **não ganham `549`** (são de qualquer país): só são limpos (`cleanPhone`). Vão para a API de opt-out e aparecem na resposta só com dígitos, sem `+`.
- `POST` e não `GET` porque grava na API de opt-out: um `GET` poderia ser repetido ou pré-carregado sozinho por navegadores e ferramentas. Até 5 envios simultâneos por marca. Cada marca é registrada no log (`info`, ou `error` se houve falha) com as contagens e o e-mail de quem rodou.
- Marca sem chave da Blip (ex.: `DS Automobiles`, `Leapmotor`) ou inválida: 400 `INVALID_QUERY_PARAMS`. Falha ao ler a Blip ou a API de opt-out: 500.

### Como os opt-outs são lidos da Blip

`getBlipOptOutPhones` pagina o tracking com `$skip`/`$take` (500 por página) até vir uma página incompleta. Os parâmetros precisam do `$`: sem ele a Blip os ignora e devolve só os 20 primeiros. O telefone sai do 5º campo do `action`; quando ele vem vazio, é lido do 6º (`<número>@wa.gw.msging.net`), e trackings sem nenhum dos dois são descartados.

### Telefones

O formato interno é **só dígitos, sem `+`** (código do país + número, ex.: `5491165633136`), e é assim que a API devolve todos os telefones. O `+` entra só no CSV baixado no front. Nenhuma fonte externa (Stellantis, Blip, API de opt-out, API do redirect link, arquivos do usuário) tem o `+` garantido, então todo telefone que vem de fora é limpo com `cleanPhone` (`helpers/phoneHelper.ts`) antes de ser comparado ou devolvido:

- `.replace(/\D/g, "")`: tira tudo que não é dígito, inclusive o `+` (`"+54 9 11 6563-3136"`, `"5491165633136"` → `"5491165633136"`);
- exige de 8 a 15 dígitos depois da limpeza; fora disso (vazio, curto demais) é inválido e descartado;
- o resultado é o formato interno usado em todas as comparações (opt-out, inscritos, cliques).
- Tudo que a API envia para bases, APIs e bancos (ex.: o `POST /OptOut` da migração) também vai sem `+`.
- Texto com outros caracteres no meio é aceito se, depois da limpeza, sobrar um número de 8 a 15 dígitos.

Por fonte: a Stellantis passa por `formatPhone` (tira tudo que não é dígito e o prefixo `549`/`54`/`9`, e põe `549`, então é indiferente ao `+`); a Blip por `getPhoneFromUserId` e pelo campo de telefone do tracking; a API de opt-out e a migração pelo próprio `cleanPhone`; o redirect link e a base do `reenganche` por `toAudiencePhone`, que parte dele.

### Erros

Todos seguem o formato padrão do Fastify:
```json
{ "statusCode": 400, "code": "INVALID_QUERY_PARAMS", "error": "Bad Request", "message": "Invalid query params: 'eventId' is mandatory; 'brand' is mandatory." }
```

| `statusCode` | `code` | Quando |
|---|---|---|
| 400 | `INVALID_QUERY_PARAMS` | Query inválida. O `message` lista um problema por parâmetro, separados por `;` |
| 400 | `INVALID_BODY` | Body inválido no `POST /audience`. Mesmo formato; em listas, só o primeiro item com problema (ex.: `'userIds.3' must be a string`) |
| 400 / 413 / 415 | `FST_ERR_CTP_*` | Do próprio Fastify: JSON inválido (400), body acima de 20 MB (413) ou sem `Content-Type: application/json` (415) |
| 400 | `INVALID_BODY` | Body inválido no `POST /auth/login` (ex.: e-mail fora do `PASSWORD_LOGIN_EMAIL_DOMAIN`) |
| 401 | `UNAUTHORIZED` | Token ausente, inválido ou expirado, ou a forma de login dele está desligada |
| 401 | `INVALID_CREDENTIALS` | Senha errada no `POST /auth/login` |
| 403 | `FORBIDDEN` | Conta fora do `GOOGLE_ALLOWED_DOMAIN` (Google) ou do `PASSWORD_LOGIN_EMAIL_DOMAIN` (sessão do login com senha) |
| 429 | `TOO_MANY_ATTEMPTS` | Senhas erradas demais no `POST /auth/login`; o header `Retry-After` diz em quantos segundos tentar de novo |
| 500 | — | Falha na Stellantis ou na Blip, ou erro interno (detalhes no log) |

## Estrutura

```
src/
├── server.ts          # sobe o servidor
├── app.ts             # monta o Fastify: CORS, login, log de respostas e rotas
├── config.ts          # lê e valida as variáveis de ambiente
├── logger.ts          # logger (pino): terminal + arquivo
├── hooks/             # auth: valida o token (ID token do Google ou sessão do login com senha)
├── routes/            # só a ligação HTTP: path → controller → { length, data }
├── controllers/       # valida a query (ou o body) e chama o service (no /audience, escolhido pelo notificationType)
├── schemas/           # schemas Zod dos query params e do body (audienceSchemas, optOutSchemas)
├── services/          # regras de negócio (montar e filtrar a audiência, opt-outs, login com senha)
├── clients/           # chamadas HTTP à Stellantis, à Blip, à API de opt-out e à API do redirect link
├── helpers/           # formatação (nome, telefone, datas), erros HTTP, chaves por marca, hash/token do login (authHelper), limite de tentativas (loginAttempts)
├── scripts/           # hashPassword: gera a senha aleatória e o PASSWORD_LOGIN_HASH (npm run hash-password)
└── types/             # tipos compartilhados
```

Uma requisição passa por: `hooks/auth` → `routes` → `controllers` (validação com `schemas`) → `services` → `clients`.

## Como estender

**Novo tipo de notificação:**
1. Em `schemas/audienceSchemas.ts`, adicione um `z.object` com o novo `notificationType` ao `audienceQuerySchema` (e o nome em `NOTIFICATION_TYPES`). Se a base vier no body, como o `lanzamiento`, use o `audienceBodySchema` (e `BODY_NOTIFICATION_TYPES`).
2. Em `controllers/audienceController.ts`, adicione o `case` chamando o service (`getAudienceController` para o `GET`, `postAudienceController` para o `POST`). Um motivo de exclusão novo entra em `ExclusionReason` (`types/audience.ts`).
3. Em `services/audienceService.ts`, implemente a regra.
4. Documente o tipo na seção [Endpoints](#endpoints) deste README.

**Nova marca:**
1. Adicione o nome em `BRANDS` (`types/audience.ts`).
2. Adicione a router key em `config.ts` e no `.env.example`.
3. Adicione o `case` em `getAuthKeyByBrand` e o nome em `BLIP_BRANDS` (ambos em `helpers/blipHelper.ts`). O valor comparado passa pelo `normalizeToUpperCase`, então fica em maiúsculas, sem acentos e sem espaços (ex.: `"DSAUTOMOBILES"`).
4. Adicione o nome em `BRANDS` do front (`frontend/src/constants.ts`).
5. Se a API de opt-out usar outro nome para a marca (como `DS` para `DS Automobiles`), mapeie em `toApiBrand` (`services/optOutApiService.ts`). Na Stellantis, o nome é comparado com o campo `marca` do cadastro.

## Logs

Cada linha é um JSON, gravado no terminal e em `LOG_FILE`:
- **`info`:** toda requisição recebida (com o e-mail do usuário logado e a forma de login), o status e o tempo de resposta, cada chamada à Stellantis/Blip e cada login com senha certo.
- **`warn`:** login com senha errada ou bloqueado, com e-mail e IP.
- **`error`:** falhas nas chamadas externas, com o body da resposta de erro.
- **`debug`:** também os bodies das respostas da API e das APIs externas, truncados em `LOG_BODY_MAX_LENGTH`. Eles contêm nomes e telefones, então evite `debug` em produção.

Headers, chaves de autenticação, a senha e o token do login nunca são registrados. O arquivo não é rotacionado; em servidores com disco temporário (ex.: Cloud Run), use os logs do terminal, que vão para o serviço de logs da plataforma.