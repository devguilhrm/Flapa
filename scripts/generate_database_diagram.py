"""Generate a Mermaid overview and validate references in the target DBML."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
source = ROOT / (sys.argv[1] if len(sys.argv) > 1 else "docs/database/target-model.dbml")
text = source.read_text(encoding="utf-8")
tables = {}
current = None
for line in text.splitlines():
    match = re.match(r"Table (\w+) \{", line)
    if match:
        current = match.group(1)
        tables[current] = {}
    elif current:
        column = re.match(r"  (\w+) (\w+(?:\([^)]*\))?)(.*)", line)
        if column and column.group(1) not in {"indexes", "Note"}:
            tables[current][column.group(1)] = (column.group(2), column.group(3))
        if line == "}":
            current = None

references = []
for table, columns in tables.items():
    for name, (_, options) in columns.items():
        inline = re.search(r"ref: > (\w+)\.(\w+)", options)
        if inline:
            references.append((table, name, *inline.groups()))
references.extend(re.findall(r"^Ref: (\w+)\.(\w+) > (\w+)\.(\w+)", text, re.M))
for child, column, parent, key in references:
    if column not in tables[child] or key not in tables.get(parent, {}):
        raise ValueError(f"Invalid reference: {child}.{column} -> {parent}.{key}")

diagram = ["erDiagram"]
for table, columns in tables.items():
    diagram.append(f"  {table} {{")
    for column, (kind, options) in columns.items():
        marker = " PK" if "[pk" in options else ""
        diagram.append(f"    {kind.split('(')[0]} {column}{marker}")
    diagram.append("  }")
for child, column, parent, _ in references:
    options = tables[child][column][1]
    parent_cardinality = "||" if "not null" in options else "|o"
    child_cardinality = "o|" if "unique" in options else "o{"
    diagram.append(f'  {parent} {parent_cardinality}--{child_cardinality} {child} : "{column}"')
source.with_suffix(".mmd").write_text("\n".join(diagram) + "\n", encoding="utf-8")
print(f"Validated {len(tables)} tables and {len(references)} foreign keys.")
