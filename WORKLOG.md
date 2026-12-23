# WORKLOG — ts-toolchain

Data: 22/12/2026. Node v26.15.1, pnpm 10.15.0. Sem git, sem push, sem publicação. Os sete projetos foram só lidos.

## 1. Inventário

| Arquivo | Comum aos sete | Próprio de cada projeto | Por que diverge |
|---|---|---|---|
| `biome.json` | Formatador, todas as regras de lint, override que desliga tamanho de função e nº de parâmetros em `*.test.ts`, `*.e2e.ts`, `test/`, `spikes/` | Lista de ignorados; pastas com `console` liberado (`scripts/`, `apps/server/scripts`, `apps/cli`, `apps/studio`, `spikes`) | Ignorados: deriva. `spikes` fora em termtalk, onair, branching, meet e voice. handsfree ignora modelos, wasm e fixtures; branching ignora `assets`, `fixtures` e schemas gerados. CLI e studio só existem em alguns |
| `tsconfig.base.json` | Idêntico nos sete | Nada | — |
| `tsconfig*.json` dos apps | Web: DOM + `vite/client`. Core: sem DOM e sem tipos. Server, studio, cli e shared: herdam a base | `include`/`exclude`; e2e com tipos `node`; handsfree usa `ESNext` + `Bundler`; shared do handsfree usa DOM; `types: []` no shared do branching | Arquitetura de cada app. |
| `vitest*.config.ts` | Níveis `unit`, `component`, `int` (30 s), provider v8, config de mutação só com unidade | Pastas e limites de cobertura; `scripts/` em unit (handsfree, branching) e em int (onair); alias do `shared` (termtalk, branching); projeto `memory` (streamdrive); modo navegador (handsfree em arquivo próprio, branching como projeto); `vitest.coverage.config.ts` (handsfree) | Exigências das SPECs. Três nomes para a mesma config de mutação (`mutation`, `stryker`): deriva |
| `stryker.config.json` | Runner, plugin, `coverageAnalysis`, repórteres, limites 90/80/70 | `mutate`; `ignorePatterns` (handsfree); nome do arquivo do Vitest | Onde fica o core de cada um |
| `playwright.config.ts` | `**/*.e2e.ts`, `fullyParallel`, repórteres html + list, trace em falha | Servidores, portas, variáveis; retries (streamdrive 0); timeouts; flags do Chromium (autoplay, áudio de arquivo, canal, viewport); condição para Firefox e WebKit (`CI`, `E2E_ALL_BROWSERS`, sempre); projetos próprios (handsfree, branching); `testIgnore` e `globalSetup` (onair) | Jornadas de cada SPEC. Vídeo ligado em uns e não em outros: deriva |
| `commitlint.config.js` | Idêntico | Nada | — |
| `.releaserc.json` | Idêntico | Nada | — |
| `mutation.yml`, `release.yml` | Idênticos | Nada | — |
| `ci.yml` | Preparo (checkout, pnpm, Node, install) e nomes dos jobs | Serviços do compose, ffmpeg, navegadores, scripts extras, jobs próprios | Infraestrutura de cada projeto |
| `.gitignore` | node_modules, dist, coverage, relatórios, `.env`, logs | `media/` com exceções (onair), modelos/wasm (handsfree), assets/fixtures (branching), wav (voice), spikes (meet) | Mídia e artefatos de cada projeto; o resto é deriva |
| Scripts da raiz | `lint`, `format`, `typecheck`, `test:*`, `verify` | Composição de `test:coverage` e `verify`; comandos de domínio | SPECs. Não foram extraídos: `package.json` não tem herança |

## 2. Decisões

- TypeScript emitido com `tsc` para `dist/` (ADR-0017). `rewriteRelativeImportExtensions` troca os `.ts` dos imports.
- Biome 2.6.11 resolve `extends` pelo nome do pacote e **concatena** `files.includes` e `overrides`. O consumidor declara só negações; repetir `**` reinclui o ignorado.
- `tsconfig/base.json` já é restrito (`lib` ES2024, `types` vazio); as variantes abrem o que precisam. `node.json` resulta nas mesmas opções do `tsconfig.base.json` dos sete (conferido).
- Ferramentas como peer dependencies opcionais; preset e plugins como dependencies. Versões dos plugins iguais às que o `semantic-release` 26.0.3 usa.
- Workflows reutilizáveis repetem os passos de preparo: um `uses: ./` dentro deles seria resolvido no repositório de quem chama.
- A configuração de mutação passa a se chamar `vitest.mutation.config.ts` em todos.
- Acrescentado um `ci.yml` para este repositório (não pedido).

### Padrões: a base pode apertar, nunca afrouxar (revisão pedida pelo orquestrador)

| O que afrouxava | Quem era afetado | Como ficou |
|---|---|---|
| Cobertura excluía `main.ts` e `telemetry.ts` | onair e handsfree (os dois); branching (`main.ts`; ele já exclui `telemetry.ts`) | Padrão exclui só testes e `*.d.ts`; `ENTRY_POINT_COVERAGE_EXCLUDE` é opcional |
| Limite global padrão de 85% | streamdrive (100) e handsfree (95), se esquecessem de declarar | Padrão 100; cada projeto declara o seu |
| `console` liberado em `**/scripts/**` e `spikes/**` | termtalk (só libera `apps/cli` e `apps/server/scripts`), onair, handsfree e os de `scripts/**` na raiz | Base não libera nada; cada projeto copia o override que já tem |
| `retries: 1` na CI | streamdrive (0) | Padrão 0; `retries` é opção do projeto |
| `tsconfig/base.json` sem `lib` (herdaria DOM) | Quem estendesse a base direto | `lib` ES2024 e `types` vazio |

Conferido sem afrouxamento: regras, formatador e overrides de teste do Biome; flags estritas do TypeScript; `coverageAnalysis` e limites 90/80/70 do Stryker; commitlint; semantic-release; workflows. `include` de unit e int passou a pegar também `scripts/`, o que hoje corresponde exatamente aos testes que handsfree, onair e branching já rodam.

Diferenças que restam ao adotar, sem relaxar limite nenhum:
- Cobertura passa a gerar `text`, `json-summary` e `html` em todos.
- Chromium recebe as flags de mídia falsa em todos (concede permissão de mídia sem perguntar) e o Firefox, as preferências equivalentes; vídeo em falha ligado em todos.
- A config de mutação passa a incluir unidade de `packages/` e de `scripts/`; no onair, passar `include: ['apps/**/src/**/*.unit.test.ts']` para manter como hoje.

### Passo a passo de migração (ajustes)

| Projeto | `noConsole: off` (override) | Cobertura: `lines`/`branches` globais | `exclude` de entrada | e2e, para manter como hoje |
|---|---|---|---|---|
| streamdrive | `**/scripts/**`, `spikes/**` | 100/100 | `...ENTRY_POINT_COVERAGE_EXCLUDE` | nada (0 retries é o padrão) |
| handsfree-web | `scripts/**`, `spikes/**` | 95/95 | nenhum | `retries: process.env.CI ? 1 : 0` |
| termtalk | `apps/cli/**`, `apps/server/scripts/**` | 85/85 | `...ENTRY_POINT_COVERAGE_EXCLUDE` | `retries` idem |
| onair | `scripts/**`, `apps/server/scripts/**` | 85/85 | nenhum | `retries` idem |
| branching-player | `apps/cli/**`, `scripts/**`, `apps/studio/**` | 85/85 | `'**/configurations/telemetry.ts'` | `retries` idem |
| meet-rooms | `apps/cli/**`, `scripts/**`, `apps/studio/**` | 85/85 | `...ENTRY_POINT_COVERAGE_EXCLUDE` | `retries` idem |
| voice-rooms | `apps/cli/**`, `scripts/**`, `apps/studio/**` | 85/85 | `...ENTRY_POINT_COVERAGE_EXCLUDE` | `retries` idem |

Os limites por pasta de cada projeto continuam iguais aos de hoje.

## 3. Arquivos criados

- Pacote: `package.json`, `biome/base.json`, `tsconfig/{base,node,browser,core}.json`, `src/{vitest,stryker,playwright,commitlint,release}/`.
- Ferramentas do repositório: `biome.json`, `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts`, `.nvmrc`, `.gitignore`, `pnpm-lock.yaml`, `scripts/{clean-dist,test-consumer}.ts`.
- Testes: `src/**/*.unit.test.ts`, `test/github-actions.unit.test.ts`, `test/consumer/`.
- Fora do pacote: `.github/workflows/{ci,mutation,release}.yml`, `.github/actions/setup/action.yml`, `templates/gitignore.template`.
- Documentos: `README.md`, `README.pt-BR.md`, `CHANGELOG.md`, `LICENSE`, `docs/adr/0017-*.md`, `WORKLOG.md`.

## 4. Commits sugeridos, em ordem

1. `chore: set up the package and its tooling`
2. `feat: add biome and typescript base configurations`
3. `feat: add vitest, stryker and playwright configuration functions`
4. `feat: add shareable commitlint and semantic-release configurations`
5. `test: verify the packed tarball in a consumer project`
6. `ci: add reusable workflows, setup action and repository ci`
7. `docs: add readmes, adr, changelog and gitignore template`

## 5. Comandos rodados (portão, com `node_modules`, `dist` e `artifacts` apagados antes)

```text
$ pnpm install                 exit=0   Done in 651ms using pnpm v10.15.0
$ pnpm verify                  exit=0   Test Files 5 passed (5) | Tests 24 passed (24)
$ pnpm build                   exit=0   node scripts/clean-dist.ts && tsc -p tsconfig.build.json
$ pnpm pack:tarball            exit=0   artifacts/joaoffnascimento-ts-toolchain-1.0.0.tgz
$ pnpm test:consumer           exit=0   16/16 consumer checks passed
$ pnpm verify                  exit=0   Test Files 5 passed (5) | Tests 24 passed (24)
$ pnpm audit --audit-level high          6 vulnerabilities found, Severity: 6 moderate
```

Dois `pnpm pack:tarball` seguidos geraram o mesmo SHA-256 (`8e5c0a1a…1125`). Vitest limitado a 4 workers.

## 6. Ensaio de migração em cópias temporárias (apagadas depois)

Feito antes da revisão dos padrões estritos; depois dela, repeti o lint nos sete (limpo) e o portão.

| Projeto | Resultado |
|---|---|
| termtalk | `pnpm verify` exit 0 (503 testes); Stryker dry run ok; Playwright listou 8 testes; commitlint e semantic-release carregaram; build web com install filtrado ok |
| branching-player | `pnpm verify` exit 0 (437 testes); Stryker dry run ok; Playwright listou 19 testes no Chromium; `vitest --project browser` 46 testes |
| streamdrive | typecheck e `test:coverage:fast` ok (568 testes); Stryker dry run ok; Playwright listou 12 e 3 testes. `verify` para no lint por 1 erro de formatação em `apps/server/src/application/streams/collect-bytes.ts`, que já existe no original |

Só a base do Biome também foi aplicada em cópias dos sete: nenhum erro novo de lint.

Não rodado: jornadas do Playwright em navegador, mutação completa, `docker build`, workflows no GitHub.

## 7. Pendências e o que depende do João

- Versionar este repositório, fazer push e criar as tags `v1.0.0` e `v1`. Só então os workflows e a ação funcionam.
- Publicar no npm, quando quiser.
- Trocar `__AUTHOR__` no `LICENSE`.
- Copiar a ADR-0017 para o kit e para os projetos.
- `docker build` de cada projeto depois de acrescentar `COPY vendor ./vendor`.

# 2.0.0 — árvore de testes e guia de tecnologias

## Arquivos

- CLI: `src/cli/`. Verificador: `src/test-layout/`. Guia: `src/tech-guide/` (código do navegador em `page/`).
- Migração (fora do tarball): `scripts/migrate-test-layout.ts`, `scripts/lib/`.
- Exemplo e capturas: `e2e/sample-project/`, `scripts/tech-guide-sample.ts`, `artifacts/tech-guide-sample/`.
- O teste de consumidor saiu de `test/consumer/` para `e2e/consumer/`; os testes de unidade, para `src/__tests__/` e `scripts/__tests__/`.
- ADR-0018 e ADR-0019 copiadas do kit.

## Commits sugeridos

1. `refactor!: move tests to the __tests__ tree`
2. `feat: add the test layout check and its command line`
3. `chore: add the one-off test layout migration script`
4. `feat: generate and verify the technology guide`
5. `test: cover the new commands in the consumer project`
6. `docs: document version 2.0.0`

## Portão

```text
$ pnpm verify          exit=0   test layout ok | Test Files 10 passed (10) | Tests 74 passed (74)
$ pnpm build           exit=0
$ pnpm pack:tarball    exit=0   artifacts/joaoffnascimento-ts-toolchain-2.0.0.tgz (35051 bytes)
$ pnpm test:consumer   exit=0   24/24 consumer checks passed
$ pnpm verify          exit=0   Tests 74 passed (74)
```

SHA-256 da 2.0.0: `d6c341449be28ad0988a8f931d0e17c49c57d3c0731aca68daee3b39ecff6231` (igual em dois empacotamentos). O tarball da 1.0.0 continua em `artifacts/`, sem alteração.

## Interpretações dos documentos do kit

- Arquivo de código sem sufixo de teste dentro de `component/`, `unit/` ou `integration/` é violação (`support-in-level`), pela frase "never under a level folder". Por isso o script de migração não leva os auxiliares de `test/component/` junto: ele os lista para `--map`.
- `*.config.*`, `apps/*/e2e/` e `apps/*/screenshots/` podem importar de `__tests__`: não são código de produção. `scripts/` não tem essa exceção.
- Um `*.test.ts` em qualquer lugar de `apps`, `packages`, `scripts` ou `src` fora da árvore é violação, inclusive no `test/` antigo.
- `pains[].evidence` exige ao menos um arquivo; o padrão não diz o mínimo.
- A vista de arquitetura não traz mais descrições fixas por camada, só o que os dados dizem.
- A página não tem animação nem rolagem suave; por isso não há regra `prefers-reduced-motion` no CSS.
- O Biome 2.6.11 analisa HTML: a base passou a ignorar `**/docs/tech-guide/index.html`.
- Os globs padrão cobrem todo nível nas raízes `apps/*/src`, `packages/*/src`, `apps/*/scripts`, `scripts` e `src`; um teste do pacote confere isso contra o verificador. Um `*.test.ts` sem o sufixo do nível dentro de pasta `__nome__` passou a ser reprovado.

## Ensaio da migração em cópias temporárias (apagadas)

Com `--map test/contracts=helpers/contracts --map test/support=helpers`: streamdrive, onair, voice-rooms, termtalk e meet-rooms (este com mapas para os auxiliares soltos) passaram no verificador. handsfree-web: `scripts/fixtures.ts` importa builders de teste (decisão do projeto). branching-player: `src/testing/` e os `*.contract.test.ts` ficam para decisão manual. No meet-rooms, typecheck passou e 533 testes passaram; as 3 falhas eram caminhos montados com `import.meta.url`, todos listados pelo script.

## Pendências e o que depende do João

- As mesmas da 1.0.0, agora com a tag `v2`.
- Revisar o visual nas capturas antes de os projetos consumirem.
- Não verificado: leitor de tela e impressão em papel (a folha de impressão foi conferida por captura).

# 2.1.0 — nomes em dois idiomas

- `technologies[].name` e `alternatives[].name` aceitam texto ou `{ "en", "pt" }`; a busca casa com os dois idiomas.
- Portão: `verify` (99 testes), `build`, `pack:tarball`, `test:consumer` (24/24), `verify`, todos exit 0.
- Tarball: 35824 bytes, SHA-256 `a5dd1ea48f3d2b88558792a987097c1fefa3b437569aaeb2ad1e76da76dbf713`. Os da 1.0.0 e 2.0.0 continuam em `artifacts/`.
- **Pedido não atendido:** um guia só com textos não gera a mesma página, byte a byte, que a 2.0.0. O código que trata o par está no script embutido; evitar a diferença exigiria manter dois scripts ou interceptar `JSON.parse` na página. Conferido com o mesmo guia nas duas versões: bloco de dados idêntico; só o script e o hash dele na CSP mudam. Quem subir de versão roda `pnpm docs:guide` uma vez.
- Commit sugerido: `feat: accept bilingual technology and alternative names`

# Plano de commits

- Arquivo: `commit-plans/ts-toolchain.json`, na pasta temporária da sessão. 20 commits; substitui as listas de commits sugeridos acima.
- Conferido numa cópia (apagada): 20 commits, nenhum vazio, todos aceitos pelo `@commitlint/config-conventional`, 133 arquivos; no fim, só `WORKLOG.md` fora.
- `artifacts/` não entra: está no `.gitignore` (saída gerada por `pnpm pack:tarball`; cada projeto versiona a sua cópia em `vendor/`).
- O repositório não tem `commitlint.config.js` próprio; a conferência usou a configuração convencional.

## Rodada 4: marcadores preenchidos (22/12/2026)

A pedido do João, o orquestrador trocou `__AUTHOR__` por "João Felipe F. Nascimento" e `__GITHUB_USER__` por `joaoffnascimento` em: LICENSE. Conferido com `pnpm verify`.

# 2.1.1 — versão de dependências em tarball

- O guia lê a versão do `package.json` de dentro de um `file:….tgz`; sem tarball, sem `package.json` ou sem `version`, mostra a especificação como escrita (`src/tech-guide/tarball.ts`).
- Portão: `verify` (109 testes), `build`, `pack:tarball` duas vezes com o mesmo SHA-256, `test:consumer` (24/24), `audit --audit-level high` (6 moderadas, nenhuma alta), `verify`.
- Tarball: 36730 bytes, SHA-256 `b2c8933a44ae321b09809c7fe876cb0e232f8ce8935e443598396744e0d470f0`.
- Prova em cópias temporárias (apagadas) dos sete projetos: só os cartões de tarball mudam.
- Commit sugerido: `fix(guide): show the version packed inside a tarball dependency`
