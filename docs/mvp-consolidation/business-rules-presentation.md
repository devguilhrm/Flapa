# Saga-senai — apresentação das regras de negócio

Roteiro em linguagem simples, consolidado em 10/12/2026. Serve para alinhar empresa, gestor, técnico e equipe de desenvolvimento.

**Como interpretar:** “definido” significa resposta explícita recebida; “proposta” significa solução sugerida para uma dúvida delegada. A apresentação descreve o produto desejado, não certifica que todas as telas e regras já estão implementadas.

Plano de mudanças: [funcionalidades e adaptações](product-scope-adaptations.md). Detalhes de engenharia: [banco e deploy](database-infrastructure-deployment.md).

## 1. Para que serve o sistema

O Saga-senai organiza inspeções dos equipamentos de uma empresa que trabalha em várias frentes. O técnico registra o estado da máquina; o gestor acompanha a execução, recebe avisos e toma decisões sobre os problemas encontrados.

O sistema precisa manter uma história confiável: qual máquina foi inspecionada, por quem, com qual formulário, em que momento e com quais fotos. Se algo estiver errado, a correção não pode fazer desaparecer o que já foi registrado.

**Fala sugerida:** “Nossa prioridade é tornar o trabalho de inspeção rastreável e facilitar a decisão do gestor. O sistema registra o fato, mostra sua origem e conserva as decisões.”

## 2. Uma empresa, várias frentes

Frente é o local ou grupo operacional em que o equipamento está trabalhando. Uma máquina pode sair da frente Norte e ir para a Sul, mas uma inspeção antiga continua pertencendo ao contexto em que aconteceu.

**Proposta para transferências:** gestor registra a mudança; inspeções antigas permanecem intactas. Reservas futuras que perderam compatibilidade precisam de reprogramação, não desaparecem automaticamente.

Exemplo: uma inspeção da segunda-feira na Norte não deve aparecer como realizada na Sul só porque a máquina foi transferida na terça.

## 3. Quem usa

### Técnico

- Consulta suas inspeções e sua agenda.
- Inicia, responde e conclui as inspeções sob sua responsabilidade.
- Anexa fotos, observações e medições.
- Prepara e publica checklists conforme a regra informada.
- Solicita cancelamento quando necessário.
- Confirma o conteúdo da inspeção que executou.

### Gestor/administrador

- Administra equipamentos e acompanha as frentes.
- Abre inspeções, organiza e reprograma agenda.
- Decide pedidos de cancelamento.
- Recebe notificações de conclusão e de problemas.
- Coordena a resolução de NCs e registra liberação da máquina.
- Consulta gráficos e análises.

O técnico não ganha acesso aos dados de todos os colegas apenas por trabalhar na mesma frente. O gestor também precisa estar autorizado ao conjunto de dados que consulta.

**A confirmar:** uma pessoa pode ter os dois papéis? Mesmo nesse caso, quem executou uma correção não pode ser a pessoa que verifica sua própria intervenção.

## 4. Web, tablet, celular e offline

A direção inicial é usar uma aplicação web com experiências diferentes por papel. Gestor utiliza desktop/tablet; técnico pode usar tablet/celular. Ambos acessam o mesmo sistema central.

Para trabalhar sem conexão, a web precisa guardar respostas e fotos no dispositivo e enviá-las depois. Isso exige armazenamento durável e uma fila de envio. Não basta manter dados apenas na memória de uma página.

**Proposta:** começar com web preparada para instalação como PWA. O APK nativo pode ser avaliado depois de testar as condições reais de campo. APK e site não precisam de bancos ou regras separados.

O usuário deve ver claramente: “salvo neste dispositivo”, “aguardando envio”, “recebido pelo servidor” e “concluído”. Sem rede, o gestor só consegue ver o que já chegou ao servidor.

## 5. Cadastro da máquina

O cadastro reúne frota, patrimônio, placa, série, QR, fabricante, categoria, modelo, ano e frente. O gestor altera os dados. Uma máquina baixada pode ser reativada por fluxo registrado.

A placa não deve ser reutilizada. A série física do fabricante precisa ser preservada. Para organizar códigos por frente/frota, a proposta é usar outro código interno, sem adulterar a série original.

O QR pode facilitar localizar a máquina, mas não deve servir como autorização para qualquer pessoa consultar documentos privados. A função exata do QR ainda precisa ser aceita.

O cadastro distingue situações diferentes:

| Expressão | O que significa |
|---|---|
| Ativa/baixada | A máquina continua habilitada no cadastro? |
| Disponível/em manutenção | Está disponível para a atividade planejada? |
| Liberada/bloqueada | Há decisão ou impedimento para seu uso? |
| Parada/operando | Qual situação operacional foi informada? |

Reativar cadastro não significa, sozinho, liberar uso. Nenhum desses estados deve afirmar que existe telemetria automática se a informação foi declarada por uma pessoa.

## 6. O checklist certo para a máquina

Checklist é a lista de perguntas da inspeção. O técnico pode prepará-lo em rascunho e publicá-lo. A interface deve ajudar a chegar ao formulário compatível por filtros encadeados de equipamento/tipo.

As respostas são conforme, não conforme e não aplicável, acompanhadas de observação e imagem quando necessário. Foto pode registrar o estado de uma máquina mesmo quando tudo está conforme.

Não aplicável precisa ser justificado. A proposta é aceitar observação, foto ou as duas. O sistema também precisa distinguir foto opcional de foto obrigatória por regra do item.

Uma nova publicação só vale para novas execuções que a selecionarem. Uma inspeção já iniciada conserva as perguntas e regras da versão escolhida. Caso contrário, alguém poderia responder uma pergunta e depois descobrir que ela foi alterada.

## 7. O que é ordem de serviço neste projeto

Ordem de serviço é a inspeção executada no equipamento. O produto não deve tratar o mesmo trabalho como três coisas independentes chamadas inspeção, ordem e manutenção.

Se o trabalho foi criado por rotina, sua origem é rotina. Se surgiu porque uma NC precisa de reavaliação, sua origem é ocorrência e precisa estar ligada a esse problema.

Podem existir várias inspeções abertas para a mesma máquina. Isso não significa permitir horários conflitantes na agenda.

## 8. Estados que as pessoas acompanham

```mermaid
flowchart LR
  A[Em aberto] --> B[Em andamento]
  B --> C[Concluída pelo técnico]
  A --> D[Cancelada pelo gestor]
```

“Em aberto” significa ainda não iniciada. Ao clicar em executar, o técnico registra o início e o gestor passa a ver “em andamento”. Ao terminar e satisfazer as regras obrigatórias, o técnico conclui.

Sair do módulo no meio não cancela a inspeção. O rascunho precisa ser recuperado. Não haverá uma etapa genérica de espera por validação do gestor para dizer que o técnico terminou.

Cancelamento de execução já iniciada e invalidação de inspeção concluída ainda precisam de contrato específico; não são exclusão dos registros.

## 9. O que fica registrado na inspeção

Título, código, equipamento, frente, local, operador, inspetor, observação, respostas, fotos, leituras dos medidores e horários.

Durante rascunho, o usuário pode corrigir os dados de negócio autorizados. Datas e horas centrais não são campos livres para editar. Se um dispositivo ficou offline, o sistema conserva a diferença entre horário informado pelo aparelho e momento em que recebeu os dados.

O fuso de apresentação é Recife. O objetivo é mostrar horários compreensíveis sem perder o instante histórico real.

## 10. Medidores e leituras

Horímetro registra horas; hodômetro registra distância. A exigência depende do modelo/configuração real da máquina. Não se deve decidir apenas pelo nome genérico da categoria.

Horas usam duas casas decimais; quilômetros são inteiros, apresentados com separadores na tela. Leituras iguais são válidas. Valor regressivo precisa de correção ou fluxo formal de troca/reset, ainda a detalhar.

Uma leitura recebida atrasada precisa ser comparada pela ordem do evento informado. O sistema não deve apagar a história simplesmente porque recebeu uma mensagem depois. Repetir o envio da mesma leitura não significa executar outra inspeção.

## 11. Agenda e cancelamento

Uma reserva define equipamento, inspetor e duração flexível. O gestor pode reprogramar. A proposta é impedir sobreposição tanto da máquina quanto do inspetor, sem exceções nesta etapa.

Uma reserva vencida fica pendente até decisão. Não será cancelada automaticamente só por passar do horário.

O técnico solicita cancelamento. O gestor recebe uma pendência e decide, registrando motivo. Até a decisão, a reserva continua existindo e o sistema deve deixar isso claro.

Duas reservas no mesmo dia são diferentes. O atendimento precisa identificar exatamente qual inspeção atendeu qual reserva.

## 12. Quando aparece uma não conformidade

NC significa um problema identificado na inspeção. Uma resposta pode produzir várias ocorrências. O inspetor informa criticidade e descreve cada problema.

**Proposta para o tratamento:** gestor atribui técnico e prazo; técnico registra o que foi feito e as evidências; gestor verifica a tentativa atual. Se reprovar, o histórico fica preservado e pode haver nova tentativa.

Não foram definidos prazos fixos por criticidade. Não devem aparecer SLAs inventados no sistema. A prioridade pode ser orientada pela criticidade, mas o prazo precisa ser informado por regra aceita ou pelo gestor.

## 13. Concluir inspeção não é liberar a máquina

O técnico conclui seu trabalho de inspeção. O gestor decide se a máquina pode ser usada. São fatos distintos.

NCs altas/críticas são impeditivas para liberação. A proposta é registrar a decisão sobre o equipamento com a inspeção que a fundamentou, responsável, justificativa e horário.

A decisão não tem vencimento automático, mas pode ser superada por novo problema ou decisão posterior. “Sem prazo” não significa continuar liberada apesar de nova NC crítica.

Depois de corrigir o impedimento, o gestor precisa registrar liberação. A simples mudança do status da NC não libera o equipamento automaticamente.

## 14. Como reconhecer um problema sanado

O responsável informou dois caminhos: gestor registra saneamento manual ou nova inspeção relacionada à ocorrência comprova conformidade.

**Proposta de proteção:** reinspeção precisa apontar a NC e o mesmo problema no mesmo equipamento. Não basta qualquer resposta conforme em outra inspeção. A decisão preserva evidência, autor e origem.

O mesmo problema resolvido uma vez não pode aumentar duas vezes os totais do radar por reenvio ou repetição de leitura. Se voltar a ocorrer realmente, é outra ocorrência, relacionada à anterior quando necessário.

## 15. Fotos e documentos

Fotos podem vir da câmera ou da galeria, em PNG/JPEG. Enquanto o conteúdo é rascunho, há necessidade de remover/substituir anexos enviados.

**Proposta para conteúdo concluído:** retirada de circulação e retificação são registradas, sem destruir bytes que já fazem parte de um documento preservado. Eliminação física fica sob administração do banco e política ainda a definir.

O inspetor confirma sua execução pelo conteúdo específico. Essa confirmação já existente não é uma assinatura com certificado digital.

O PDF deve seguir identidade visual empresarial e conter identificação, local, leituras, respostas, fotos ou referências, NCs, inspetor, confirmação e situação de liberação conhecida na emissão. Alteração posterior gera documento complementar/versionado.

Há uma pendência de escopo: o PDF foi citado como futuro e também como requisito para atendimento. A proposta é incluí-lo no fluxo de entrega, com geração que possa repetir após falha sem perder a inspeção concluída.

## 16. Notificações que fazem diferença

O gestor recebe conclusão normal. Se houver NC, recebe aviso diferenciado, indicando quantidade e maior criticidade. Um aviso de conclusão não deve esconder que há problema grave.

Também são propostos avisos de atribuição, mudança de agenda, pedido/decisão de cancelamento, submissão/reprovação de correção e liberação/bloqueio.

A primeira entrega pode usar caixa interna. Push depende de configuração própria; criar uma notificação no banco não prova que um aparelho a recebeu. O sistema deve diferenciar recebimento, envio e leitura.

## 17. Radar e análise para o gestor

Somente o gestor consulta gráficos e análises. Técnico e gestor podem fornecer dados conforme suas permissões; fornecer dados não concede acesso a todas as estatísticas.

As fórmulas já aceitas são mantidas. Exemplo com 100 horas de operação, 20 de reparo e duas falhas resolvidas:

| Indicador | Resultado |
|---|---:|
| MTBF | 50 horas |
| MTTR | 10 horas |
| Disponibilidade | Aproximadamente 83,33% |
| R(50), no modelo exponencial | Aproximadamente 36,79% |

Os totais devem ter origem consultável e cada fato só pode ser contado uma vez. Tempo de espera por decisão sobre NC não vira automaticamente reparo ativo.

O mês será fechado. Correções posteriores precisam de ajuste identificado, não de alteração silenciosa. A política final de retificação ainda precisa ser aceita. Nesta fase não há metas automáticas e não haverá união automática de causas sinônimas.

## 18. Histórico e responsabilidades

O histórico deve mostrar alterações, decisões e autores. A retenção foi definida como indeterminada. Isso exige planejar armazenamento e backup, especialmente das fotos.

O administrador do banco controla operações de eliminação/exportação administrativa. O gestor/administrador é responsável pelo procedimento de restauração e pela homologação, com separação das credenciais técnicas.

Não há dados de volume nem compromisso mensurável de recuperação definidos. “Não pode parar” deve virar um plano técnico e testes; não é garantia obtida apenas instalando o sistema.

## 19. Possibilidades para aceitar a entrega — P07

| Modalidade | Como funciona | Limite |
|---|---|---|
| Demonstração acompanhada | Equipe executa roteiro com empresa | Não substitui uso independente pelos usuários |
| Homologação guiada | Gestor/técnico executam cenários em ambiente separado e registram resultados | Requer responsáveis e dados preparados |
| Piloto de campo | Uso controlado numa frente com aparelhos reais, inclusive offline | Exige suporte, critérios de interrupção e recuperação |

**Recomendação:** homologação guiada seguida de piloto controlado. Aceite deve registrar versão do software, cenários, aprovador e pendências que impedem operação. Não confundir apresentação acadêmica com aceite operacional da empresa.

## 20. Demonstração do percurso ideal

1. Gestor cadastra máquina e cria reserva para um técnico.
2. Técnico abre sua agenda, inicia e o gestor vê o início recebido.
3. Técnico registra leituras, respostas e fotos; interrompe e recupera rascunho.
4. Técnico conclui; gestor recebe aviso normal ou especial com NC.
5. Documento é emitido sem alterar o conteúdo anterior.
6. NC impeditiva passa por correção/reinspeção relacionada.
7. Gestor verifica o saneamento e registra liberação.
8. Radar do gestor permite chegar aos dados que formaram as contagens.

Cada passo precisa ser comprovado no produto. Até lá, esta apresentação é referência das regras desejadas e propostas, não anúncio de funcionalidades concluídas.
