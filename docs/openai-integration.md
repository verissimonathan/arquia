# Conexão com o plano ChatGPT

Decisão do usuário: manter Sign in with ChatGPT; não provisionar API key nem cobrança do operador.

Implementação do piloto local baseada na documentação oficial consultada em 31/10/2026:

- [Visão geral e elegibilidade](https://developers.openai.com/siwc/token-sharing-open-source)
- [Registro dinâmico, PKCE e identidade](https://developers.openai.com/siwc/token-sharing-open-source/sign-in)
- [Sessões, renovação e revogação](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions)
- [Modelos e inferência](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
- [Limites da prévia](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations)

O caminho direto documentado atende aplicativos abertos/locais. Primeiro registro usa `dynamic_agent_client`; a troca de código usa o client ID efetivamente emitido, nunca esse identificador de registro. O host UUID é persistido e reutilizado. O callback precisa usar loopback `127.0.0.1`, não substituir por `localhost`.

A implementação mantém uma conta ChatGPT ativa por conta Arquia neste dispositivo, com mapeamento preservado ao desconectar. Não há picker de múltiplas contas/workspaces nesta versão. Acesso concedido deve incluir `chatgpt.tokens.use.direct`. A listagem de modelos é consultada com o mesmo token que será usado na inferência; o usuário escolhe o modelo. Imagens são entradas aceitas quando o modelo escolhido oferece suporte; geração de imagens não é usada para construir a geometria.

Não há chamada real antes da autorização do usuário. Foram verificados tokens assinados sintéticos e falhas de state, nonce, audience e streaming. Conexão real, refresh com o provedor, disponibilidade da conta e qualidade da leitura continuam sendo verificações necessárias no piloto.

Para disponibilizar como SaaS comercial/remoto, solicitar a integração adequada e revisar registro, consentimento, armazenamento e callback. Não publicar este servidor local presumindo que a elegibilidade pessoal se transfere ao serviço hospedado.
