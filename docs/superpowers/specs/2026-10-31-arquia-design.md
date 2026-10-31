# Arquia — da planta à casa navegável

Data: 31/10/2026. Status: aprovado pelo usuário; implementação depende da revisão do plano e escolha da forma de execução.

## Intenção

Ajudar pessoas leigas a visualizar a própria casa e experimentar móveis antes de decidir uma disposição. O usuário envia fotos dos ambientes e uma imagem da planta com medidas, confere a interpretação, monta a decoração em uma maquete e confirma o projeto para gerar um tour realista por dentro da casa. O projeto é salvo para continuar depois. Uma evolução para profissionais é possível, mas não determina a complexidade inicial.

## Decisões confirmadas na conversa

- Entrada por fotos da casa e planta com medidas, inclusive desenho à mão.
- Conferência da interpretação antes da geração da casa.
- Visão de maquete para selecionar cômodos e adicionar e organizar móveis.
- Paredes, portas e janelas ficam fixas após a geração; não haverá editor arquitetônico no MVP.
- Depois de decorar, o usuário confirma e gera a navegação realista.
- O tour é para caminhar e visualizar. A edição de móveis acontece na maquete.
- O usuário pode salvar e retomar o projeto com os itens e suas posições.
- A prévia atual foi aceita como referência para o fluxo e deve ser preservada.

## Objetivos e limites

Objetivo: permitir que uma pessoa sem experiência em modelagem percorra o fluxo completo e reconheça no tour o mesmo espaço que organizou na maquete.

O MVP não inclui CAD/BIM, documentação de obra, validação estrutural, orçamento, compra de móveis, colaboração simultânea ou edição de paredes. Não promete reconstrução fotográfica perfeita a partir de poucas imagens.

Antiobjetivos: inventar medidas ausentes silenciosamente; mudar a disposição dos móveis ao criar o tour; apresentar imagem ou panorama estático como se fosse uma casa em que se pode caminhar livremente; perder alterações ao voltar ao projeto; exigir que o leigo opere ferramentas profissionais.

## Abordagens consideradas

1. **Conversão direta das imagens em 3D:** menos etapas, mas a pessoa só percebe erros de interpretação depois de gerar a casa. Não escolhida.
2. **Interpretação assistida e conferência antes do 3D:** permite confirmar medidas incertas e montar uma geometria consistente antes da decoração. Escolhida pelo usuário.

Para o tour, a proposta técnica é uma cena 3D contínua derivada dos mesmos dados da maquete. Panoramas conectados dão uma experiência próxima de Street View, mas restringem os pontos de vista e dificultam manter móveis e escala consistentes. Uma cena 3D permite caminhar, olhar e reencontrar os móveis editados. Essa escolha é proposta técnica, sujeita à aprovação deste documento.

## Jornada

### 1. Criar projeto e enviar materiais

Dar nome ao projeto, enviar a planta e fotos e associar cada foto a um cômodo. Proposta de escopo: casa térrea, um pavimento, arquivos JPG/PNG/WebP; limites de tamanho e quantidade ficam para o planejamento técnico. Não solicitar endereço.

A interface explica que as medidas da planta definem a escala e as fotos ajudam a interpretar aparência, aberturas e acabamentos. Deve ser possível corrigir associações ou substituir os materiais antes da confirmação.

### 2. Conferir a interpretação

A IA propõe uma representação estruturada de cômodos, paredes, portas, janelas e medidas. O sistema apresenta um resumo visual da planta e os dados que precisam de confirmação. Medidas ausentes ou conflitantes ficam explícitas; a pessoa pode preencher valores ou reenviar uma planta mais clara.

Proposta: corrigir números e confirmar informações detectadas nesta etapa, sem ferramentas para desenhar ou mover paredes. Confirmar a altura do teto se não estiver informada. A geração só prossegue quando os dados essenciais da geometria estiverem resolvidos e forem consistentes. Casos que exigem redesenhar a planta pedem novos materiais em vez de produzir um resultado enganoso.

### 3. Gerar e decorar a maquete

Construir uma casa 3D verdadeira a partir da planta conferida, vista de cima ou em perspectiva, com paredes visualmente recortadas para facilitar o acesso. A maquete atual em SVG continua como referência de experiência, não como motor final.

Selecionar cômodo, adicionar móveis de um catálogo inicial e selecionar, mover, girar ou excluir cada item. Proposta: catálogo pequeno de modelos licenciados com dimensões reais; alteração livre da escala de um modelo não faz parte do MVP. Mostrar as dimensões antes de inserir. Impedir que um móvel seja colocado atravessando paredes ou fora do piso utilizável; conflitos entre móveis podem receber indicação visual. Objetos decorativos elevados ficam para uma evolução; o catálogo inicial prioriza itens apoiados no piso.

Mover a câmera na maquete não altera a posição dos móveis. O usuário pode salvar explicitamente e deve ver o estado de salvamento. Proposta: salvamento automático complementar, com indicação de erro e opção de tentar novamente. Uma falha de geração nunca descarta a versão editável.

### 4. Confirmar e gerar tour

“Confirmar e gerar tour” salva uma revisão do projeto e cria o tour a partir dessa revisão. Exibir preparação, sucesso ou falha, com nova tentativa. A preparação usa a geometria existente, acrescenta os recursos visuais necessários e define pontos de entrada seguros; não pede à IA para reinventar a casa.

Proposta de realismo inicial: 3D com materiais fisicamente plausíveis, iluminação coerente, sombras e móveis bem acabados, ajustado ao navegador. Não é uma promessa de aparência fotográfica. Fotos podem orientar materiais; não se assume que cada foto se torne uma textura utilizável ou reconstrua áreas que não mostra.

### 5. Entrar na casa

Câmera em primeira pessoa na altura dos olhos. Olhar ao redor e caminhar por áreas transitáveis, com colisão em paredes e móveis relevantes. Portas permitem passagem; câmera não sai do imóvel nem atravessa paredes. Selecionar um cômodo oferece um ponto de entrada seguro naquele ambiente. Caso um cômodo esteja bloqueado, permitir voltar para a maquete e ajustar os móveis.

Proposta de controles: mouse/toque para olhar; teclado no computador e controles de toque no celular para deslocamento. Instruções curtas, saída sempre visível e liberação do cursor com Escape quando houver captura. Implementação deve oferecer forma de explorar sem depender exclusivamente de captura do mouse.

O tour não tem edição. “Voltar a decorar” reabre a maquete. Alterações posteriores marcam o tour como desatualizado; a versão anterior permanece identificada pela revisão e pode ser visualizada até a geração da nova. Não atualizar o tour silenciosamente.

### 6. Retomar

Em “Meus projetos”, mostrar nome, miniatura, última atualização e se o tour acompanha a revisão atual. Reabrir carrega os materiais associados, a casa conferida, os itens, as dimensões e transformações e o estado do tour.

Proposta: conta do aplicativo com projetos privados e armazenamento no servidor para retomar em outro dispositivo. O armazenamento local do mockup é apenas demonstrativo. Autenticação do aplicativo é separada da autorização de uso de modelos OpenAI.

## Base técnica proposta pelo assistente

- TypeScript e React para a interface; React Three Fiber sobre Three.js para as duas visualizações. O planejamento define o framework web, versões e ferramentas de apoio compatíveis.
- Babylon.js foi investigado como alternativa com ferramentas de cena próprias. React Three Fiber é a preferência inicial para integrar o editor à interface React e reutilizar objetos entre as visualizações, não uma conclusão de superioridade universal.
- Dados da casa em unidades métricas, com identificadores estáveis de cômodos, paredes, aberturas e instâncias de móveis. A IA retorna dados estruturados; validações geométricas independentes precedem a construção da cena. Código gerado pelo modelo não é executado como parte da interpretação.
- Mesma representação canônica para maquete e tour; materiais, recortes de parede, câmera e qualidade podem variar. Posições, dimensões e aberturas não podem variar.
- Catálogo de ativos GLB/glTF otimizados e com permissão de uso documentada. A geração de móveis arbitrários por IA não integra o primeiro catálogo.
- Backend para autenticação, acesso privado aos arquivos e projetos, orquestração de interpretação e revisões do tour. Banco e infraestrutura ficam para o planejamento; não se presume um fornecedor já aprovado.
- Geração com estados persistentes e tentativas idempotentes. Falha ou encerramento da aba não apaga o projeto; limites, custos e orçamento de processamento serão definidos antes de operar com usuários externos.
- Qualidade visual adaptável e carregamento sob demanda; não carregar simultaneamente todos os ativos e fotos. Priorizar computador para edição e garantir exploração e controles utilizáveis em celular. Metas de desempenho serão definidas e verificadas em dispositivos representativos.

## OpenAI e autenticação

O usuário sugeriu conectar a própria conta OpenAI por OAuth. A documentação consultada em 31/10/2026 distingue identidade e autorização para uso do plano ChatGPT. Há condições de elegibilidade e disponibilidade diferentes para projetos abertos, pessoais locais, privados selecionados e integrações comerciais. Não assumir que qualquer aplicativo comercial pode usar livremente a assinatura do usuário.

Proposta: manter a integração desacoplada e verificar elegibilidade, registro do aplicativo e suporte às entradas de imagem antes de escolher esse caminho. Se o projeto não for elegível, apresentar a alternativa de API com cobrança ao operador e obter a decisão antes de integrar chamadas pagas. Não reutilizar credenciais de Codex nem armazenar chaves ou tokens no código do navegador. A conexão da OpenAI não será requisito para a pessoa reabrir um projeto salvo ou explorar um tour já preparado.

Fontes primárias:
- https://developers.openai.com/siwc/website
- https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt
- https://r3f.docs.pmnd.rs/getting-started/introduction
- https://editor.babylonjs.com/

## Verificação de aceitação

- Materiais válidos chegam à conferência; planta ilegível, medidas conflitantes e dados ausentes têm tratamento visível e não geram escala inventada.
- Uma planta de referência conferida produz cômodos e aberturas nas posições e dimensões esperadas.
- Inserir, mover, girar, excluir, salvar, sair e reabrir preserva os mesmos itens e transformações.
- Confirmar produz um tour da revisão correta. Uma cadeira colocada na maquete aparece na mesma posição no tour.
- É possível olhar, caminhar, passar por portas e alternar cômodos sem atravessar a geometria impeditiva.
- Alterar a maquete depois da geração indica que o tour ficou desatualizado; falhas e novas tentativas não alteram o projeto confirmado.
- Usuários diferentes não acessam arquivos, projetos ou tours privados uns dos outros.
- Um teste com leigos verifica se conseguem concluir o fluxo e distinguir decoração de exploração, além de avaliações de desempenho e controles nos dispositivos alvo.

## O que fica para o planejamento

Modelo e custo de interpretação, schema e validações geométricas, catálogo e licenças, tratamento de paredes e portas, pontos de entrada e colisão, persistência e autenticação, trabalhos de geração, desempenho, acesso a arquivos, recuperação de falhas e sequência de entrega. Esses detalhes devem respeitar as decisões acima. Recursos pagos e elegibilidade OAuth precisam estar resolvidos antes da integração correspondente.

## Prévia preservada

Referência descartável: `.superpowers/brainstorm/preview/content/house-flow.html`. Possui SVG ilustrativo e salvamento local demonstrativo. Não contém o motor 3D, IA ou backend do produto. A pasta `.superpowers/` deve ser ignorada pelo Git por conter artefatos locais e chave de sessão do companion.
