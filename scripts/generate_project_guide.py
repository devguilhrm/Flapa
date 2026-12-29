"""Create an inventory of source files without describing target artifacts as code."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "src/main/java/com/asagitech/management"
PURPOSE = {
    "access": "Identidade local, provisionamento e autorização por frente",
    "fleet": "Equipamentos, referências de frota, lotação e histórico",
    "checklists": "Definições, publicação versionada e elegibilidade de checklist",
    "serviceorders": "Ordem, execução, evidências e revisão preservada",
    "nonconformities": "Intervenção e verificação independente",
    "documents": "PDF de conteúdo confirmado",
    "scheduling": "Reserva e atendimento por ID",
    "synchronization": "Comando offline e recibo durável",
    "notifications": "Outbox, Kafka, inbox e leitura privada",
    "analytics": "Indicadores calculados sobre fatos centrais",
    "platform": "Transações, segurança, relógio e contratos compartilhados",
}
ROLES = {
    "api": "Contrato público entre módulos",
    "domain": "Regra de negócio independente de framework",
    "application": "Caso de uso, porta ou projeção interna",
    "configuration": "Composição Spring de dependências",
}
SPECIAL = {
    "ManagementApplication": "Inicializa o único executável Spring Boot e seu component scan",
    "CanonicalManifest": "Serializa/decodifica campos UTF-8 com comprimento e calcula SHA-256",
    "DatabaseTransactions": "Executa transações JDBC; usa savepoint NESTED dentro da transação de sync",
    "ApiSecurityConfiguration": "Aplica JWT stateless e escopos às rotas de negócio",
    "SecurityConfiguration": "No perfil base, permite health e documentação; bloqueia negócio",
    "TimeConfiguration": "Disponibiliza Clock UTC para os casos de uso",
    "ApiExceptionHandler": "Traduz erros de negócio e integridade em respostas HTTP",
    "NotificationPublisher": "Publica primeiro evento pendente de cada agregado e preserva retry",
    "NotificationListener": "Recebe JSON do Kafka e delega ao consumidor idempotente",
    "NotificationConfiguration": "Configura agendamento, retry e publicação no DLT",
    "PdfReportRenderer": "Renderiza manifesto preservado em páginas PDF com PDFBox",
    "JdbcDashboardQuery": "Calcula indicadores autorizados em snapshot REPEATABLE_READ",
    "JdbcEventOutbox": "Grava evento de revisão/NC dentro da transação de negócio",
    "OrderOperationAdapter": "Traduz sete tipos de comando offline para os mesmos casos de uso online",
    "SyncService": "Coordena dependências, replay autorizado e recibos com savepoints",
    "JdbcSyncStore": "Persiste dispositivos e recibos sob lock, sem executar comandos de negócio",
}

lines = [
    "# Arquivos e pastas", "",
    "Inventário gerado por `scripts/generate_project_guide.py`. Os contratos e algoritmos estão em "
    "[API](api-guide.md) e [algoritmos](algorithms.md).", "",
    "## Raiz e organização", "",
    "| Caminho | Função |", "|---|---|",
    "| `pom.xml` | Java 25, dependências e ciclos Surefire/Failsafe/Spring Boot |",
    "| `mvnw`, `mvnw.cmd`, `.mvn/wrapper/maven-wrapper.properties` | Maven Wrapper em Unix/Windows e distribuição fixada |",
    "| `AGENTS.md` | Orientações de TDD, DDD, fronteiras e critérios contra código desnecessário |",
    "| `README.md`, `HELP.md` | Entrada da documentação e comandos |",
    "| `.env.example` | Referência de variáveis; sem credenciais reais e sem carregamento automático |",
    "| `.gitignore`, `.gitattributes` | Exclusão de artefatos/segredos e convenções Git |",
    "| `src/main/java` | Código produtivo por capacidade de negócio |",
    "| `src/main/resources` | Configuração Spring e migrations |",
    "| `src/test/java` | Testes rápidos e integrações reais |",
    "| `specs/service-orders` | Especificação, plano e tarefas observáveis da fatia |",
    "| `scripts` | Regeneração dos guias e diagramas |",
    "| `docs` | Contexto, contratos, fórmulas e operação |",
    "| `target` e arquivos `.log` | Saídas locais descartáveis; não são fonte de implementação |", "",
    "## Código produtivo", "",
    "Dependências apontam para o núcleo. `adapters/in` recebe HTTP/Kafka; `adapters/out` implementa "
    "persistência/PDF. Cada arquivo abaixo é uma classe, enum, interface ou record com consumidor concreto.", "",
]
for module in sorted(PURPOSE):
    lines += [f"### {module}", "", PURPOSE[module] + ".", "", "| Arquivo | Responsabilidade | Operações públicas |", "|---|---|---|"]
    for file in sorted((BASE / module).rglob("*.java")):
        parts = file.relative_to(BASE / module).parts
        role = ROLES.get(parts[0], "Adaptador de entrada" if "in" in parts else "Adaptador de saída")
        purpose = SPECIAL.get(file.stem, f"{role}: `{file.stem}`")
        methods = sorted(set(re.findall(r"\bpublic\s+(?:static\s+)?[\w.$<>, ?\[\]]+\s+(\w+)\s*\(", file.read_text(encoding="utf-8"))))
        methods = [name for name in methods if name != file.stem]
        link = "../" + file.relative_to(ROOT).as_posix()
        lines.append(f"| [{file.stem}]({link}) | {purpose} | {', '.join('`'+name+'`' for name in methods) or 'Contrato/tipo ou composição por injeção'} |")
    lines.append("")
lines += ["A inicialização reside em [ManagementApplication](../src/main/java/com/asagitech/management/ManagementApplication.java).", "", "## Recursos e testes", "", "| Arquivo | Função |", "|---|---|"]
for file in sorted((ROOT / "src/main/resources").rglob("*")):
    if not file.is_file():
        continue
    if file.suffix == ".sql":
        role = "Migration incremental; ordem e invariantes descritas no guia de banco"
    elif "base" in file.name:
        role = "Perfil sem DataSource; funções de negócio desativadas"
    else:
        role = "Configuração de datasource, Kafka, multipart e nome da aplicação"
    lines.append(f"| [{file.name}](../{file.relative_to(ROOT).as_posix()}) | {role} |")
for file in sorted((ROOT / "src/test/java").rglob("*.java")):
    role = "Integração Failsafe com PostgreSQL" if file.stem.endswith("IT") else "Teste Surefire de comportamento/arquitetura"
    lines.append(f"| [{file.stem}](../{file.relative_to(ROOT).as_posix()}) | {role} |")
lines += ["", "## Documentação e ferramentas", "", "| Arquivo | Função |", "|---|---|"]
for folder in ("docs", "specs", "scripts"):
    for file in sorted((ROOT / folder).rglob("*")):
        if not file.is_file() or file.name == "project-structure.md" or "__pycache__" in file.parts:
            continue
        if file.suffix == ".md":
            role = next((line.lstrip("# ") for line in file.read_text(encoding="utf-8").splitlines() if line.startswith("# ")), "Guia")
        elif file.suffix in (".dbml", ".mmd"):
            role = "Modelo aplicado/exportado" if file.stem.startswith("applied") else "Modelo alvo expandido" if file.stem.startswith("target") else "Diagrama de arquitetura/fluxo"
        else:
            role = "Ferramenta local de regeneração"
        lines.append(f"| [{file.relative_to(ROOT).as_posix()}](../{file.relative_to(ROOT).as_posix()}) | {role} |")
lines += ["", "Regenerar: `python scripts/generate_project_guide.py`. Novas classes precisam de responsabilidade real, contrato quando necessário e testes de comportamento; não criar camadas vazias para preencher uma árvore.", ""]
(ROOT / "docs/project-structure.md").write_text("\n".join(lines), encoding="utf-8")
print(f"Documented {len(list(BASE.rglob('*.java')))} production Java files.")
