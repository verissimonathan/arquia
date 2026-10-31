# Verificação e piloto

## Verificado nesta implementação

- Maquete 3D real: renderização orbital, portas vazadas, pisos, materiais e móveis GLB em metros.
- Navegador: conferir planta de exemplo, adicionar cadeira, mover, tentar girar junto à parede (operação bloqueada), salvar, confirmar tour, caminhar e olhar por uma porta para o cômodo vizinho.
- Suite unitária/integrada: geometria, revisões, validação de imagens e autenticação das rotas; ver resultado final de `npm test` no relatório de entrega.
- Testes de navegador automatizados: 4/4 passaram em execução sequencial, cobrindo jornada e validação de materiais em desktop e perfil Android/Chrome. Não são medições de desempenho em hardware móvel real.
- Supabase remoto: RLS de dois usuários, conflito de revisão; dados sintéticos revertidos em transação. Advisors de segurança sem avisos após o schema inicial.

## Verificações ainda dependentes do usuário/ambiente

- Criar/usar uma conta Arquia com email confirmado; salvar e reabrir um projeto em outro dispositivo.
- Autorizar **Continue with ChatGPT**, escolher modelo com visão e processar uma planta real; conferir erros de leitura, refresh e consumo do plano.
- Testar o fluxo com três pessoas leigas e registrar onde precisam de ajuda.
- Medir FPS com 30 móveis em Android real e computador com GPU integrada. Meta: 30 FPS móvel / 50 FPS computador; não declarar metas atingidas com base apenas em emulação.
- Validar fotos de interiores variados, plantas giradas e manuscritas, vírgulas decimais, múltiplas medidas conflitantes e imagens insuficientes.
- Testar interrupção de rede, sessão expirada, retomada de jobs, conflito entre abas e falha de WebGL.

## Restrições do piloto

Um pavimento; sem editor arquitetônico; sem reconstrução fotográfica perfeita. O realismo atual vem de geometria, materiais e luz, não de imagens generativas. Os controles de posição usam incrementos de 15 cm e rotação de 15°, com proteção das portas. O tour não edita móveis. O piloto não foi publicado.
