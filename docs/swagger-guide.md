# Swagger e OpenAPI

A especificação é gerada a partir dos controllers com springdoc-openapi 3.2.1, compatível com o Spring Boot 4.2 utilizado neste projeto. A dependência e a compatibilidade estão descritas no [guia oficial](https://springdoc.org/getting-started.html).

## Abrir a documentação

Com a API iniciada na porta padrão:

- Interface: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- Especificação JSON: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)
- Especificação YAML: [http://localhost:8080/v3/api-docs.yaml](http://localhost:8080/v3/api-docs.yaml)

Os GETs da documentação são públicos. As chamadas de negócio continuam exigindo token, escopo e autorização contextual. As operações estão agrupadas por função e possuem resumo e indicação de escopo em português. A documentação considera apenas caminhos `/api/v1/**`.

Para a API completa, configure PostgreSQL e OIDC conforme [README](../README.md) e [operação](operations.md). O Swagger utiliza os próprios endpoints reais: executar um POST pela interface pode gravar dados no banco configurado.

O perfil `base` pode iniciar sem banco:

```powershell
$env:JAVA_HOME="$env:USERPROFILE/.jdks/ms-25.0.4.1"
.\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=base'
```

Nesse perfil, o Swagger descreve somente o health. Os controllers de negócio ficam desativados; para visualizar e executar suas operações, inicie o perfil padrão com a infraestrutura configurada. A especificação reflete os controllers presentes em cada contexto, não um catálogo estático de features futuras.

## Usar o JWT

1. Obtenha o token de acesso no emissor OIDC do ambiente.
2. Clique em **Authorize** na interface.
3. Informe somente o token no esquema `bearerAuth`; o Swagger acrescenta `Bearer` ao header.
4. Execute uma operação compatível com os escopos do token e com as frentes do usuário.

O Swagger não emite tokens nem cria permissões. O `sub` deve corresponder a um usuário local ativo. A descrição de cada operação informa o escopo necessário. A autorização não é persistida pelo Swagger ao recarregar a página.

As respostas das rotas podem conter UUIDs e valores que precisam existir no banco. Use os cadastros e consultas para obter IDs válidos; substituir um ID por texto de exemplo não cria o recurso. Em alterações, informe `expectedVersion` atual. Para sync, examine `state` mesmo com HTTP 200 e decodifique a string JSON de `result`.

## Arquivos e esquemas

O envio de evidência usa `multipart/form-data`: selecione `file`, UUID da evidência e versão esperada. O servidor valida PNG/JPEG, limite de 10 MB e 25 megapixels. O PDF é descrito como resposta binária `application/pdf`; imagens como `image/png` ou `image/jpeg`.

DTOs tipados expõem seus campos e restrições automaticamente. Consultas que retornam `Map<String,Object>` continuam com esquema genérico: consulte [contrato HTTP](api-guide.md) e [algoritmos](algorithms.md) para a semântica dos campos. A geração automática não transforma essas projeções em contratos totalmente tipados.

## Desabilitar no ambiente

```powershell
$env:API_DOCS_ENABLED='false'
```

Essa variável desativa a geração da especificação e a página de entrada do Swagger. Não altera permissões das rotas de negócio nem o health. O padrão é `true`.

## Validar

```powershell
.\mvnw.cmd '-Dtest=OpenApiHttpTest,OpenApiDisabledHttpTest' test
.\mvnw.cmd verify
```

Os testes rápidos verificam JSON, esquema Bearer, health público, redirecionamento, página, JavaScript e configuração local da UI, além da desativação. A integração com PostgreSQL verifica documentação das rotas de negócio, resumos, escopos descritos, multipart, PDF e proteção real de endpoints. Exporta a especificação gerada para `target/openapi.json`, artefato descartável do build.

Atualize as anotações dos controllers ao mudar o contrato. Domínio e aplicação permanecem sem dependência de Swagger. A configuração compartilhada fica em `platform/configuration/OpenApiConfiguration.java`.
