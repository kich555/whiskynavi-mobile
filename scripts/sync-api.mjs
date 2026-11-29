import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import ts from "typescript";
const webProject = resolve(process.argv[2] ?? "../whiskynavi");
const source = await readFile(resolve(webProject, "src/apis/generated/api.ts"));
// This mobile release excludes the blind-tasting domain, including generated
// contracts. Keep it excluded when refreshing the shared web API snapshot.
const text = source.toString("utf8");
const parsed = ts.createSourceFile(
  "api.ts",
  text,
  ts.ScriptTarget.Latest,
  true,
);
const excludedExportPattern =
  "^(Bt[A-Z]|bt(?:Admin|Member)|getBt(?:Admin|Member))|^(Catalog|Summary|ReviewEntry|ReviewStatus|RestrictionEdit)$";
const excluded = new RegExp(excludedExportPattern);
const removed = parsed.statements.filter((statement) => {
  const names = ts.isVariableStatement(statement)
    ? statement.declarationList.declarations.map((declaration) =>
        declaration.name.getText(parsed),
      )
    : statement.name
      ? [statement.name.getText(parsed)]
      : [];
  return names.some((name) => excluded.test(name));
});
// Orval sometimes emits the function's terminating semicolon as a separate
// statement. Remove it with that declaration rather than attach it to a survivor.
const removedDeclarations = removed.length;
const removedSet = new Set(removed);
for (let index = 1; index < parsed.statements.length; index++) {
  const statement = parsed.statements[index];
  if (
    ts.isEmptyStatement(statement) &&
    removedSet.has(parsed.statements[index - 1])
  ) {
    removed.push(statement);
    removedSet.add(statement);
  }
}
removed.sort((a, b) => a.pos - b.pos);
let contract = text;
for (const statement of removed.toReversed()) {
  contract =
    contract.slice(0, statement.getFullStart()) + contract.slice(statement.end);
}
await mkdir("src/apis/generated", { recursive: true });
await writeFile("src/apis/generated/api.ts", contract);
await writeFile(
  "api-provenance.json",
  JSON.stringify(
    {
      sourceRepository: "whiskynavi",
      sourceFile: "src/apis/generated/api.ts",
      sha256: createHash("sha256").update(contract).digest("hex"),
      sourceSha256: createHash("sha256").update(source).digest("hex"),
      mode: "shared API snapshot with blind-tasting contracts excluded",
      excludedExportPattern,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `API contract synced; excluded ${removedDeclarations} blind-tasting declarations. Run typecheck, test and E2E before committing.`,
);
