# Entrega local — Arquia

Data: 31/10/2026. Branch: `codex/arquia-web`, worktree gerenciado pelo Codex. A prévia anterior permanece no checkout original.

## Implementado

Aplicação React com maquete 3D real em metros, catálogo de oito GLBs originais, adição/movimento/rotação/remoção de móveis, confirmação e tour contínuo em primeira pessoa. As duas visualizações usam a mesma geometria e instâncias de móveis. Há colisões, portas transitáveis, entrada por cômodo, controles de toque/teclado, modo leve e recuperação da visualização.

Supabase **arquia** fornece autenticação, projetos privados com revisões, snapshots imutáveis de tours e bucket privado de imagens. O backend valida/decode as imagens, remove metadados, controla limites e registra estados de interpretação. OAuth local do ChatGPT tem PKCE, validação OIDC, tokens locais protegidos, renovação serial, seleção de modelo e consumo de Responses SSE com confirmação de término.

## Evidência

- 34 testes unitários/integrados passaram após as correções da revisão.
- As quatro jornadas automatizadas passaram novamente após as correções da revisão: desktop completo em 43,2 s, Android/Chrome emulado em 25,1 s, mais os dois testes de materiais; 4/4 passaram.
- Build de produção passou, com motor 3D carregado sob demanda e vendors separados.
- SQL remoto com dados sintéticos e rollback provou isolamento entre proprietários, rejeição de revisões antigas, confirmação idempotente e preservação do tour após editar o projeto.
- Supabase security advisors sem avisos; instalação final das dependências sem vulnerabilidades conhecidas no audit.
- Conferência visual no navegador: maquete, edição, retomada, caminhada, giro de câmera e porta para outro cômodo. Layout móvel sem transbordamento horizontal.

## Revisão independente

O revisor encontrou cinco pontos importantes e nenhum crítico. Todos receberam regressões observadas falhando antes das correções:

1. Interseções com bordas colineares: corrigidas por interseção de polígonos com área positiva.
2. Incertezas do provedor: mantidas e impedem confirmação; não são descartadas por código.
3. Abertura apontando para parede inexistente: geometria inválida é normalizada para `house:null` antes da tela.
4. Salvamento atrasado de outro projeto: fila e aplicação do resultado isoladas por geração de projeto.
5. Interpretação atrasada após troca de projeto: resultado só se aplica à geração e revisão de origem.

## Decisões de execução e seus limites

- **Supabase em lugar de SQLite/sessões próprias**, por escolha explícita do usuário. Custo: configuração/limites do serviço e políticas RLS precisam acompanhar futuras evoluções.
- **Piloto local**, sem publicação no Sites. Custo: ainda não há URL de produção nem fluxo comercial/remoto homologado.
- **Ledger mantido diretamente**, pois os scripts MSYS da skill falharam no host Windows. Custo: evidências ficam em commits, testes e este relatório, sem o executor shell da skill.
- **Móveis GLB originais** em vez de modelos externos. Custo: catálogo inicial menor e estilo visual próprio; não representa produtos comerciais reais.
- **Colisão determinística em um pavimento**, sem motor físico geral. Custo: não atende escadas, gravidade ou múltiplos pavimentos.
- **Vitest 5 corrigido** em vez da versão 3 inicialmente planejada. Custo: o ambiente de testes acompanha a versão nova; dependências estão fixadas no lockfile.
- **Controles de 15 cm e 15°**, em vez de arrastar diretamente cada móvel. Custo: edição menos fluida; a câmera continua orbital e a colocação é validada.
- **Novas tentativas explícitas da interpretação**, com lease persistente, em vez de chamadas automáticas ocultas. Custo: falhas transitórias pedem outro clique; não há consumo automático extra do plano.
- **Testes WebGL sequenciais e Android/Chrome emulado**. Custo: não substituem medidas de FPS em aparelho real nem testes em Safari.

## Pendências externas e menores

Nenhuma conta ChatGPT foi autorizada automaticamente e nenhuma planta privada foi enviada à IA. O usuário deve entrar no Arquia, autorizar **Continue with ChatGPT**, selecionar um modelo com visão e conferir uma planta real. Assim se validam elegibilidade, catálogo, consentimento, refresh, limites e qualidade da extração. Auth por email e retomada em outro dispositivo também precisam ser conferidos com a conta do usuário.

O teste com três leigos e as metas de FPS em aparelhos reais continuam pendentes. O R3F ainda emite aviso de depreciação de `Three.Clock`; a cena funciona. O chunk do motor Three continua grande, mesmo separado e carregado sob demanda; otimização adicional deve ser guiada por medições nos aparelhos do piloto.

Não houve merge, push, PR ou implantação. Arquivos de ambiente e credenciais estão ignorados no Git.
