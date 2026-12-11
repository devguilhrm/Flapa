# Trabalho e evidência

- [x] Java 25, estrutura modular e regras AGENTS em inglês para código/arquivos.
- [x] Ordem, checklist, revisão, foto, pendências, selagem, confirmação e PDF.
- [x] Retificação e NC preservada, ciclos e verificador independente.
- [x] Protocolo de comandos offline e recibos duráveis.
- [x] Transporte Kafka e notificações idempotentes.
- [x] Agenda, cálculos centrais e indisponibilidade explícita de confiabilidade sem coleta.
- [x] Migrations, modelo aplicado/alvo, diagramas e guias.
- [x] Surefire/Failsafe e verificação local Java 25.
- [ ] Projeto APK e seus testes de reinício/conectividade: aplicação externa a este repositório.
- [ ] Provedor OIDC/push e infraestrutura de homologação: configuração de ambiente.
- [ ] Extensões detalhadas em docs/features.md: coleta de confiabilidade, delta, fotos de correção e demais comandos ainda não expostos.

## Consulta visual — documento de equipamentos (11/12/2026)

- [x] Ler texto e sete imagens do documento, instruções locais, referências e skills aplicáveis.
- [x] Demonstrar falha de comportamento para quantidade anunciada e limpeza de filtros: dois novos cenários falharam antes da implementação; os sete existentes passaram. O primeiro comando foi impedido por `spawn EPERM` e não foi contado como falha de negócio; a reexecução com subprocessos permitidos comprovou os cenários.
- [x] Reorganizar resumos, busca, abas e listas dos três painéis conforme Equipamentos/Home, preservando arquivos, componentes e fluxos de tratamento.
- [x] Animar altura com CardResize existente e respeitar movimento reduzido: no Chrome, altura passou de 1279 px por 1154/1047/962 px até 748 px; duração CSS de 300 ms. Movimento reduzido zerou as transições de altura e indicador.
- [x] Verificar tratamento, filtros, tipagem, testes, formatação, arquitetura e build: 55 arquivos de testes e 310 testes aprovados; nove testes da página aprovados. Tipagem, build, Prettier e arquitetura (251 arquivos fiscalizados) aprovados.
- [x] Registrar verificações visuais: Chrome headless na rota `/inspecoes`, com sessão demonstrativa isolada. Foram conferidos os três painéis nas larguras 320, 390, 768, 1024, 1280 e 1440 px, temas claro/escuro (36 combinações), sem rolagem horizontal. Controles principais medidos com pelo menos 44 px, foco único na cápsula de busca e setas alternando foco/seleção das abas. Capturas revisadas em celular e desktop; contraste de alertas/seleção escuros e largura da busca de ocorrências corrigidos.
- [x] Conferir calendário após filtro sem resultados: popup coube em 390 px, Escape fechou e devolveu foco ao acionador; limpar filtros restaurou três ocorrências. A área com altura animada permite o calendário ultrapassar seus limites sem corte.

Limites: validação com dados demonstrativos e armazenamento local; não houve homologação com API real, dispositivo físico ou leitor de tela. Backend, migrations e protocolo offline não foram alterados nesta fatia visual. O servidor de desenvolvimento já existente foi preservado.
