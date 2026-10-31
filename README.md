# Arquia

Aplicativo web para transformar uma planta com medidas e fotos em uma casa navegável. Fluxo: materiais → conferência → decoração na maquete → confirmação → tour em primeira pessoa.

## Rodar localmente

Requer Node 24 ou superior. Neste checkout, o `.env` ignorado pelo Git já aponta para o projeto Supabase **arquia**. Em outro checkout, copiar `.env.example` para `.env` e preencher URL e chave **publishable**; nunca colocar uma chave secreta ou `service_role` no frontend.

```sh
npm ci
npm run dev:server
# Em outro terminal:
npm run dev
```

Abrir **http://127.0.0.1:5173**. A API escuta somente em `127.0.0.1:3001`. O piloto OAuth é local; esta configuração não é um backend público de produção.

Use **Conhecer por dentro** para testar a casa de exemplo sem cadastro. Confira a planta, adicione móveis e confirme o tour. Na maquete, arraste para orbitar e use o catálogo/controles para posicionar os móveis. No tour, arraste para olhar e use WASD, setas ou os controles de caminhada. O modo de exemplo fica explicitamente identificado e pode ser salvo no navegador.

## Supabase

Projeto conectado: `coyilfswxjgeatqyaath` (**arquia**). O schema aplicado remotamente está em `supabase/schema.sql`, com histórico de migration no projeto. Não reaplicar o script inteiro em um banco já configurado.

- Supabase Auth: email/senha e confirmação de email, conforme a configuração do projeto.
- `projects`: dados métricos e decoração com RLS por proprietário e comparação de revisão.
- `tours`: snapshots confirmados imutáveis, derivados da revisão salva no servidor.
- `interpretation_jobs`: estados persistentes e leases de interpretação, recuperáveis na próxima solicitação após interrupção.
- `house-materials`: bucket privado. Imagens passam pelo backend, são decodificadas, normalizadas para WebP e têm metadados removidos.

A listagem de projetos, arquivos e RPCs usa a sessão do usuário; a aplicação não precisa de chave administrativa. O banco foi verificado com dois usuários sintéticos dentro de uma transação revertida, testando isolamento e conflito de revisão.

## Conectar ChatGPT

O usuário escolheu usar seu plano ChatGPT, sem criar chave de API. Depois de entrar na conta do Arquia e salvar planta/fotos, a conferência oferece **Continue with ChatGPT**. O navegador abre a autorização oficial e retorna a `http://127.0.0.1:3001/auth/callback`. Se a conta for elegível e autorizar uso do plano, escolha um dos modelos retornados pela conta e informe a altura medida do teto antes de interpretar.

Os tokens nunca vão para o navegador ou o Supabase. O registro local usa criptografia AES-GCM e arquivos com permissão restrita em `data/chatgpt/`, ignorada pelo Git. Não copiar essa pasta para outro computador nem versioná-la. A conexão pode ser desconectada na tela, com tentativa de revogação remota.

O fluxo usa PKCE, state/nonce por tentativa, validação OIDC por assinatura, audiência e emissor, e renovação serial dos tokens. Inferência usa apenas `https://api.openai.com/v1/responses`, com `store:false`, `stream:true` e espera por `response.completed`. Não usa credenciais do Codex nem endpoints internos do ChatGPT.

## Vercel e GitHub

Site: https://arquia-two.vercel.app · Repositório privado: https://github.com/verissimonathan/arquia. A branch `main` está conectada ao projeto `arquia` da Vercel.

A publicação usa o preset Vite, os assets de `dist/` e a função `api/[...path].ts`, que adapta o backend Fastify ao runtime Node da Vercel. Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` nas variáveis do projeto. `APP_ORIGIN` pode fixar o domínio público; os domínios de produção e deployment da Vercel também são aceitos como origens.

As imagens são normalizadas no navegador para até 2400 px e 4 MB antes de passar pela função; o servidor continua validando e removendo metadados. O OAuth com armazenamento local de tokens fica exclusivo do executável local. A versão hospedada permite editor, tour, login e projetos/imagens privados, mas informa que a interpretação pelo plano ChatGPT ainda precisa de integração remota habilitada.

**Limite de validação:** nenhuma conta ChatGPT foi conectada automaticamente e nenhuma planta real foi processada nesta implementação. O login, a disponibilidade do modelo e a leitura real precisam ser validados pelo usuário com sua própria autorização. A experiência 3D foi testada com a casa de referência. OAuth de aplicativos comerciais/remotos tem condições de acesso diferentes: ver `docs/openai-integration.md`.

## Verificação

```sh
npm test
npm run typecheck
npm run test:node-api # verifica a API compilada em Node ESM, sem loader TypeScript
npm run build
npm run test:e2e  # Chromium: instalar com npx playwright install chromium se necessário
npm run assets  # regenera os GLBs originais; não é necessário para executar
```

Testes cobrem escala, vãos, polígonos inválidos, colocação de móveis, colisão de caminhada, snapshots, fila de salvamento, decodificação de imagens, autenticação das rotas e validação OAuth/SSE. QA visual da jornada foi realizado no navegador integrado. O roteiro de piloto e os limites de validação estão em `docs/pilot-checklist.md`.

## Estrutura

`src/domain`: geometria e contratos; `src/scene`: renderização comum; `src/features`: materiais, editor, tour, conta e projetos; `server`: uploads, interpretação e OAuth; `public/catalog`: oito GLBs originais; `supabase/schema.sql`: schema remoto; `docs/superpowers`: design e plano.

A prévia anterior permanece no checkout original em `.superpowers/brainstorm/preview/content/house-flow.html` e não foi substituída. O aplicativo real está no worktree da branch `codex/arquia-web`.
