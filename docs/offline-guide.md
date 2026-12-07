# APK e sincronização offline

O APK pode ser escrito em **Java ou Kotlin**. A linguagem do backend não determina a do Android. Configure a toolchain Android compatível com seu Gradle/AGP; Java 25 do servidor não significa que o aplicativo deve usar bytecode Java 25. Este repositório implementa o servidor, não contém um projeto Android.

## Preparação

Autenticar no emissor, consultar frentes, equipamentos, checklists completos e classificações. Consultar ordens paginadas, `/history`, revisão e `/content` para recuperar perguntas, respostas e referências de fotos. Persistir esse material em Room e as imagens em diretório privado. Identificar os dados pelo usuário/frente; bloquear o uso por outro usuário e retirar acesso local ao sair da conta conforme a política do aplicativo.

O servidor ainda não fornece feed delta, tombstones ou um snapshot global consistente entre várias chamadas. Fazer reconciliação completa por páginas e por agregado; não usar `MAX(id)` como cursor de mudanças. Ordens/revisões preservadas não são excluídas pelo fluxo público. Nunca apagar a fila local para igualá-la ao snapshot remoto.

## Fila durável no Android

Uma transação Room salva a edição local e sua operação de envio. Gerar UUIDs antes de ficar offline. Cada operação contém dispositivo, chave, tipo, payload, dependência, versão-base, estado, número de tentativas e próxima tentativa. O payload torna-se imutável quando o envio começa. Fotos têm sua própria fila de bytes/hash e estado de upload.

Estados sugeridos: `PENDING → SENDING → ACKNOWLEDGED`; interrupção em `SENDING` permite reenvio da mesma chave/corpo. `CONFLICT` preserva conteúdo local e remoto para decisão; `REJECTED` exige correção explícita e uma nova chave. WorkManager retoma envio com conectividade e backoff. UI distingue salvo no dispositivo, recebido no servidor e confirmado/selado.

## Protocolo do servidor

1. Registrar `/sync/devices` com UUID estável. Propriedade é vinculada ao usuário.
2. Enviar `OPEN_ORDER`, depois `CREATE_REVISION` dependente da abertura, depois respostas dependentes da criação.
3. Receber versão central; transmitir arquivos com seus UUIDs pelo endpoint multipart. Reenvio do mesmo arquivo não duplica bytes. Fotos obrigatórias pendentes impedem selagem.
4. Enviar `SEAL_REVISION` e depois `CONFIRM_REVISION`, usando hash central. A confirmação não deve ser fabricada antecipadamente pelo cliente.
5. Gravar o recibo central localmente antes de remover a operação da fila.

O servidor ordena chaves JSON recursivamente, calcula SHA-256 de tipo/payload/dependência, bloqueia o dispositivo e verifica recibos. Mesma chave e corpo retorna o resultado persistido; chave com corpo diferente gera 409. Dependência ainda não aplicada gera `DEPENDENCY_PENDING` sem recibo terminal. Os casos de uso são os mesmos do fluxo online.

Transação externa protege recibo; savepoint protege o comando. Falha de regra desfaz o comando e pode persistir rejeição/conflito. Falha técnica faz rollback integral. ACK perdido é recuperado pelo reenvio. `APPLIED` revalida acesso ao agregado antes de devolver conteúdo. Revogação do dispositivo e perda da frente impedem operações futuras; não tornam possível apagar remotamente um dispositivo desconectado.

Nesta versão, recibos não são eliminados automaticamente. Retenção, janela máxima offline, revogação administrativa por API, delta, merge assistido e upload resumível precisam de especificação antes de serem habilitados. Não existe last-write-wins silencioso.

`SyncService` coordena esse fluxo, `OfflineOperation` protege identidade/dependência e `JdbcSyncStore` cuida dos locks e SQL. A migration V10 preserva payload e dependência nas novas operações e impede alteração/exclusão de recibos. Conteúdo ausente em recibos anteriores à V10 é legado conhecido; o replay usa seu hash original. Uma chave com corpo diferente nunca substitui o conteúdo original.

## Aceite do APK futuro

Testar processo morto entre edição/envio/ACK, reinício do aparelho, perda de conexão durante foto, ACK perdido, duas edições na mesma versão, usuário revogado, falta de espaço e relógio local errado. O teste do backend já demonstra recibo durável e deduplicação; não substitui esses testes reais no Android.
