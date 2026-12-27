import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const LINK_TAG_NAMES = new Set(["Link", "TabTrigger", "ExternalLink"]);

function collectSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      files.push(fullPath);
    }
  }
  return files;
}

function hasAsChildAttribute(attrs: ts.JsxAttributes): boolean {
  return attrs.properties.some((prop) => {
    if (!ts.isJsxAttribute(prop) || !ts.isIdentifier(prop.name)) return false;
    if (prop.name.text !== "asChild") return false;
    if (!prop.initializer) return true;
    if (
      ts.isJsxExpression(prop.initializer) &&
      prop.initializer.expression?.kind === ts.SyntaxKind.FalseKeyword
    ) {
      return false;
    }
    return true;
  });
}

function findDirectElementChild(
  node: ts.JsxElement,
): ts.JsxOpeningLikeElement | undefined {
  for (const child of node.children) {
    if (ts.isJsxElement(child)) return child.openingElement;
    if (ts.isJsxSelfClosingElement(child)) return child;
  }
  return undefined;
}

function findUnsafeStyleViolations(filePath: string, source: string): string[] {
  const sf = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const violations: string[] = [];

  function visit(node: ts.Node) {
    if (ts.isJsxElement(node)) {
      const tagName = node.openingElement.tagName.getText(sf);
      if (
        LINK_TAG_NAMES.has(tagName) &&
        hasAsChildAttribute(node.openingElement.attributes)
      ) {
        const directChild = findDirectElementChild(node);
        if (directChild) {
          for (const prop of directChild.attributes.properties) {
            if (
              !ts.isJsxAttribute(prop) ||
              !ts.isIdentifier(prop.name) ||
              prop.name.text !== "style" ||
              !prop.initializer ||
              !ts.isJsxExpression(prop.initializer) ||
              !prop.initializer.expression
            ) {
              continue;
            }
            const expr = prop.initializer.expression;
            const { line } = sf.getLineAndCharacterOfPosition(
              prop.getStart(sf),
            );
            if (
              ts.isArrowFunction(expr) ||
              ts.isFunctionExpression(expr) ||
              ts.isArrayLiteralExpression(expr)
            ) {
              violations.push(
                `${filePath}:${line + 1} passes a ${ts.SyntaxKind[expr.kind]} style directly inside <${tagName} asChild>; @radix-ui/react-slot merges style via object spread and wipes function/array styles`,
              );
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return violations;
}

describe("<Link asChild> direct child style safety", () => {
  it("forbids function or array styles on direct children of <Link asChild>", () => {
    const files = collectSourceFiles("src");
    const violations = files.flatMap((file) =>
      findUnsafeStyleViolations(file, readFileSync(file, "utf8")),
    );
    expect(violations).toEqual([]);
  });

  it("detects function and array style violations in synthetic JSX", () => {
    const fnViolation = findUnsafeStyleViolations(
      "synthetic.tsx",
      `<Link href="/a" asChild><Pressable style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })} /></Link>`,
    );
    const arrayViolation = findUnsafeStyleViolations(
      "synthetic.tsx",
      `<Link href="/a" asChild><Pressable style={[styles.card, { opacity: 1 }]} /></Link>`,
    );
    const safeObject = findUnsafeStyleViolations(
      "synthetic.tsx",
      `<Link href="/a" asChild><Pressable style={{ opacity: 1 }} /></Link>`,
    );
    expect(fnViolation).toHaveLength(1);
    expect(arrayViolation).toHaveLength(1);
    expect(safeObject).toEqual([]);
  });
});
