# @joaoffnascimento/ts-toolchain

Configuração de ferramentas compartilhada para projetos TypeScript em Node.js 26: Biome, TypeScript, Vitest, Stryker, Playwright, commitlint e semantic-release. Somente configuração: nenhum código de runtime.

Por que existe e o que muda nas decisões anteriores: [ADR-0017](https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/adr/0017-share-tooling-configuration-through-a-versioned-package.md) (em inglês).

## Entradas

| Entrada | O que oferece | O que fica no projeto |
|---|---|---|
| `./biome` | Formatação e regras de lint | Caminhos ignorados a mais, pastas onde `console` é permitido |
| `./tsconfig/*.json` | `base`, `node`, `browser`, `core` | `include`, `exclude`, opções locais do compilador |
| `./vitest` | Projetos `unit`, `component`, `int`, cobertura, config de mutação | Pastas e limites de cobertura, aliases, projetos extras |
| `./stryker` | Runner, plugins, limites 90/80/70 | O que mutar |
| `./playwright` | Navegadores, mídia falsa, repórteres, sem repetições | Servidores, portas, tempos limite, jornadas |
| `./commitlint` | Conventional Commits | Nada |
| `./release` | semantic-release na `main` com changelog | Nada |

As ferramentas continuam nas `devDependencies` do projeto (são peer dependencies opcionais). O preset do commitlint e os plugins do semantic-release vêm com este pacote.

### Biome

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.11/schema.json",
  "extends": ["@joaoffnascimento/ts-toolchain/biome"],
  "files": { "includes": ["!vendor", "!spikes"] },
  "overrides": [{ "includes": ["apps/cli/**"], "linter": { "rules": { "suspicious": { "noConsole": "off" } } } }]
}
```

O Biome 2.6.11 resolve o `extends` pelo nome do pacote. Ele **concatena** `files.includes` e `overrides`: liste só as suas negações e os seus overrides. Repetir `"**"` reinclui o que a base ignora, e o Biome acusa `noBiomeFirstException`. Os caminhos são relativos ao projeto que estende.

A base não permite `console` em lugar nenhum: o projeto libera `scripts/**`, `spikes/**` ou pastas de CLI com um override próprio. Ela desliga os limites de tamanho de função e de parâmetros em testes, e2e e spikes, ignora Markdown e pastas geradas e respeita o `.gitignore`.

### TypeScript

```json
{ "extends": "@joaoffnascimento/ts-toolchain/tsconfig/node.json", "include": ["src"] }
```

| Arquivo | `lib` | `types` |
|---|---|---|
| `base.json` | ES2024 | nenhum |
| `node.json` | ES2024 | `node` |
| `browser.json` | ES2024, DOM, DOM.Iterable | `vite/client` |
| `core.json` | ES2024 | nenhum: igual ao `base.json`, então globais de DOM e Node não compilam |

Todos usam as flags estritas, só sintaxe apagável, módulos `NodeNext` e `noEmit`. Projetos empacotados pelo Vite podem trocar `module` por `ESNext` e `moduleResolution` por `Bundler`.

### Vitest

```ts
// vitest.config.ts
import { createVitestConfig, ENTRY_POINT_COVERAGE_EXCLUDE, TEST_GLOBS } from '@joaoffnascimento/ts-toolchain/vitest';

export default createVitestConfig({
  include: { unit: [...TEST_GLOBS.unit, 'tools/__tests__/unit/**/*.unit.test.ts'] },
  coverage: {
    include: ['apps/server/src/**/*.ts'],
    exclude: [...ENTRY_POINT_COVERAGE_EXCLUDE, '**/thumbnail.worker.ts'],
    thresholds: { lines: 85, branches: 85, 'apps/server/src/{domain,application}/**': { lines: 95, branches: 95 } },
  },
});
```

```ts
// vitest.mutation.config.ts
import { createMutationVitestConfig } from '@joaoffnascimento/ts-toolchain/vitest';

export default createMutationVitestConfig();
```

- Os padrões são estritos: limite de **100%** de linhas e ramos, e só `**/__tests__/**`, `**/*.test.ts` e `**/*.d.ts` ficam fora. O projeto declara um limite menor, e passa `ENTRY_POINT_COVERAGE_EXCLUDE` (`**/main.ts`, `**/configurations/telemetry.ts`) se não medir a sua inicialização.
- Cada nível é lido de `__tests__/` em `apps/*/src`, `packages/*/src`, `apps/*/scripts`, `scripts` e `src`: todo teste que o `test-layout` aceita é executado. Testes `int` expiram em 30 s.
- `include` **substitui** os globs de um nível. `exclude` soma aos padrões; `thresholds` troca o limite global e acrescenta limites por pasta.
- `alias` aponta um pacote do workspace para os fontes, para o Stryker rodar a cópia mutada. Passe nas duas configurações.
- `extraProjects` acrescenta níveis como modo navegador ou testes de memória. Use `extends: true` neles.

### Stryker

```js
// stryker.config.mjs
import { createStrykerConfig } from '@joaoffnascimento/ts-toolchain/stryker';

export default createStrykerConfig(['apps/server/src/domain/**/*.ts']);
```

Lê `vitest.mutation.config.ts` e exclui os arquivos de teste. Espalhe o resultado para acrescentar opções como `ignorePatterns`. Apague o `stryker.config.json`: ele tem prioridade sobre o `.mjs`.

### Playwright

```ts
// playwright.config.ts
import { createPlaywrightConfig } from '@joaoffnascimento/ts-toolchain/playwright';
import { defineConfig } from '@playwright/test';

const base = createPlaywrightConfig({
  baseURL: 'http://localhost:8080',
  webServer: { command: 'pnpm start', url: 'http://localhost:8080/health', reuseExistingServer: false },
  chromiumArgs: ['--autoplay-policy=no-user-gesture-required'],
});

export default defineConfig(base, { timeout: 60_000 });
```

- O Chromium recebe câmera e microfone falsos. Firefox (idem, por preferências) e WebKit entram quando `CI` está definido; `hasOtherBrowsers` troca essa condição.
- Sem repetições, porque repetir esconde uma jornada instável. O projeto que aceitar uma passa `retries` no segundo argumento.
- `testDir` é `apps/web/e2e`, `testMatch` é `**/*.e2e.ts`, rastros e vídeos ficam guardados em caso de falha.
- Todo o resto vai no segundo argumento de `defineConfig`, que junta projetos pelo nome.
- `projects` substitui os navegadores padrão. Monte-os com `createChromiumProject(extraArgs)`, `createOtherBrowserProjects()` e `FAKE_MEDIA_ARGS`.

### commitlint

```js
// commitlint.config.js
export default { extends: ['@joaoffnascimento/ts-toolchain/commitlint'] };
```

### semantic-release

```json
{ "extends": "@joaoffnascimento/ts-toolchain/release" }
```

## Árvore de testes

```bash
ts-toolchain test-layout [--level <pasta>=<sufixo>]...
```

Falha, com caminho e regra, quando a árvore da [ADR-0018](https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/adr/0018-keep-tests-in-a-dedicated-tree.md) é quebrada: `outside-tree`, `unknown-folder`, `suffix-mismatch`, `support-in-level`, `test-in-support`, `missing-mirror`, `production-import` e `e2e-location`. Um nível que só um projeto tem é declarado, por exemplo `--level memory=.memory.test.ts`. Arquivos de configuração e `apps/*/e2e/` podem importar de `__tests__`.

## Guia de tecnologias

```bash
ts-toolchain tech-guide build   # grava docs/tech-guide/index.html
ts-toolchain tech-guide check   # falha com dados inválidos, arquivo inexistente, dependência sem explicação ou página desatualizada
```

O único arquivo escrito à mão é `docs/tech-guide/guide.json`; o formato está no [padrão do guia de tecnologias](https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/tech-guide-standard.md) ([ADR-0019](https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/adr/0019-generate-the-technology-guide-from-checked-data.md)). O `name` de uma tecnologia ou de uma alternativa é um texto, ou `{ "en", "pt" }` quando o nome precisa de tradução, como o de uma prática. Cada tecnologia tem uma fonte: `packages`, `version` com `versionSource`, `platform` ou `practice`. A página é um único arquivo sem pedidos de rede. Há um exemplo completo em `e2e/sample-project/`; `pnpm sample:guide` o gera e fotografa cada vista em `artifacts/tech-guide-sample/`.

## Migrar da 1.x

1. Suba a versão no `package.json` e rode `pnpm install`.
2. Mova os testes. A partir de um clone deste repositório:

```bash
node scripts/migrate-test-layout.ts <projeto> --dry-run --map test/support=helpers --map test/contracts=helpers/contracts
```

   Rode de novo sem `--dry-run`. Ele move os arquivos e reescreve os imports relativos. **Não** corrige caminhos montados em execução (`import.meta.url`) nem escritos em configuração: lista essas ocorrências e os arquivos que não soube posicionar.
3. Atualize `include` e `exclude` dos `tsconfig`, os níveis extras do Vitest (`apps/*/src/__tests__/<nível>/**`) e o Stryker. Acrescente `**/__tests__` ao `.dockerignore` das imagens de produção.
4. Escreva `docs/tech-guide/guide.json` e acrescente os scripts:

```json
{
  "test:layout": "ts-toolchain test-layout",
  "docs:guide": "ts-toolchain tech-guide build",
  "docs:guide:check": "ts-toolchain tech-guide check",
  "verify": "pnpm lint && pnpm typecheck && pnpm test:layout && pnpm docs:guide:check && pnpm test:coverage"
}
```

## Fora do pacote

Estes arquivos são usados a partir deste repositório, não do pacote.

**GitHub Actions** só funcionam depois do push deste repositório para o GitHub e da tag `v2`. Até lá, mantenha os workflows que cada projeto já tem. Só a sintaxe do YAML foi verificada; eles nunca rodaram.

```yaml
# um job no ci.yml
steps:
  - uses: actions/checkout@v5
  - uses: joaoffnascimento/ts-toolchain/.github/actions/setup@v2
  - run: pnpm verify
```

```yaml
# mutation.yml
on:
  schedule:
    - cron: "0 6 * * 1"
  workflow_dispatch:
jobs:
  stryker:
    uses: joaoffnascimento/ts-toolchain/.github/workflows/mutation.yml@v2
```

```yaml
# release.yml
on:
  workflow_run:
    workflows: [ci]
    branches: [main]
    types: [completed]
permissions:
  contents: write
  issues: write
  pull-requests: write
jobs:
  release:
    if: ${{ github.event.workflow_run.conclusion == 'success' }}
    uses: joaoffnascimento/ts-toolchain/.github/workflows/release.yml@v2
```

**`.gitignore`** não tem `extends`: copie [`templates/gitignore.template`](https://github.com/joaoffnascimento/ts-toolchain/blob/main/templates/gitignore.template) e acrescente as linhas do projeto.

## Instalação

```bash
pnpm add -D @joaoffnascimento/ts-toolchain
```

Precisa do Node.js 26. As ferramentas são peer dependencies opcionais: instale as das entradas que usar, nas versões que o `package.json` pede.

`@commitlint/config-conventional`, `@semantic-release/changelog` e `@semantic-release/git` vêm com o pacote e podem sair das `devDependencies` do projeto.

## Testar uma versão antes de publicar

1. Aqui: `pnpm pack:tarball`.
2. Copie `artifacts/*.tgz` para `vendor/` no projeto e dependa dele com `file:vendor/<nome>.tgz`.
3. Em todo estágio de Dockerfile que roda `pnpm install`, acrescente `COPY vendor ./vendor` antes.

## Subir a versão e atualizar os consumidores

1. Mude o código, suba `version` no `package.json`, registre no `CHANGELOG.md`. **Nunca reempacote uma versão que um projeto já usa**: o lockfile dele fixa o checksum do tarball.
2. Rode o portão abaixo.
3. Crie a tag (`v2.x.y`) e mova a tag `v2`, pela qual os workflows são referenciados.
4. Publique: `pnpm publish`, que roda o portão de novo.
5. Em cada projeto: suba a versão, rode `pnpm install` e `pnpm verify`.

Atualizar o Biome é uma versão nova aqui, porque a peer dependency é exata.

## Desenvolvimento

```bash
pnpm install
pnpm verify          # lint com a própria base, typecheck, árvore de testes, testes de unidade
pnpm pack:tarball    # gera dist/ e grava artifacts/*.tgz
pnpm test:consumer   # instala o tarball num projeto temporário e roda cada ferramenta
```

## Licença

MIT
