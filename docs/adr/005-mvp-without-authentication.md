# ADR 005 — Integração MVP sem autenticação de backend

Estado: direção aceita pelo usuário em 11/12/2026; desenho técnico registrado para implementação na feature 005.

## Contexto

O usuário determinou integrar funcionalmente o MVP sem autenticação no backend por enquanto. Hoje a API usa Resource Server, escopos e `@AuthenticationPrincipal Jwt`; os casos de uso recebem o subject, resolvido por `JdbcAccessPolicy` em `usuario.identidade_externa`. Somente `permitAll()` deixaria controllers sem principal. Um ator fixo para todas as ações quebraria autoria, destinatários, agenda e verificação independente.

## Decisão

Adicionar perfil explícito `mvp-no-auth`, com API acessível sem Bearer e sem dependência de issuer/JWK. Preservar o perfil autenticado existente, tornando as configurações mutuamente exclusivas. Não usar `base`: ele desliga módulos operacionais e não serve à integração.

No perfil MVP, selecionar usuário ativo provisionado no catálogo e frente correspondente na interface. Enviar `X-Actor-Id` com UUID do usuário em requisições operacionais, inclusive imagens, PDFs e sync. O servidor resolve esse usuário e sua `identidade_externa`, usando uma pequena fronteira de ator HTTP compartilhada pelos controllers; não introduzir dependência de servlet no domínio/aplicação. No perfil autenticado a mesma fronteira obtém o subject do principal validado e ignora identidade declarada pelo cliente.

Sem cabeçalho ou UUID inválido: erro 400 tipado e por campo/cabeçalho; usuário inexistente/inativo ou frente não vinculada: erro contextual estável. Bootstrap controlado de usuários/frentes precede a primeira operação e não depende de catálogo já autenticado. Health e documentação continuam públicos. O mecanismo de seleção não exige senha e não deve simular um login seguro.

Existência, atividade e vínculos continuam checados como consistência operacional. Perfis declarados conduzem a experiência gestor/técnico e políticas de negócio; não oferecem garantia de autorização, pois qualquer cliente pode declarar outro ator. Revisão independente exige dois IDs diferentes, sem alegar prova de identidade. Horário é central e trilha registra a identidade declarada/origem do modo MVP.

Downloads usam fetch com o cabeçalho e Blob/object URL revogada após uso; tags `img` e links diretos não conseguem acrescentar esse cabeçalho. Não colocar ator em URL nem propagar segredo inexistente por query string.

## Alternativas

- Liberar rotas mantendo parâmetro Jwt: rejeitada, pois causa principal nulo e falhas de execução.
- Ator administrador global fixo ou JWT falso: rejeitada, pois falseia autoria e esconde acoplamento à autenticação.
- Remover definitivamente Spring Security: rejeitada, pois destrói a capacidade existente e amplia o diff além da integração.
- Exigir OIDC agora: contrário à instrução explícita do usuário.

## Consequências e critérios

Atualizar OpenAPI conforme perfil, erros, CORS e cliente HTTP. Testes HTTP reais devem cobrir acesso sem Bearer, dois atores, ausência de ator, usuário inativo, downloads e ciclos de NC. Garantir por teste que o perfil autenticado ainda rejeita acesso anônimo e não aceita `X-Actor-Id` como substituição do JWT. O ambiente MVP é sem autenticação, condição que deve aparecer no guia de execução. Reintroduzir autenticação produtiva é trabalho futuro, não condição para concluir esta feature.
