import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOTS = ["src/components/native", "src/features"];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith(".tsx")) out.push(full);
  }
  return out.sort();
}

function lineNumberAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

function findMultiActionRows(file, text) {
  const findings = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isRowStart =
      /flexDirection:\s*["']row["']/.test(line) ||
      /styles\.row\b/.test(line) ||
      /actionRow|buttonRow|footerActions|ctaRow/i.test(line);
    if (!isRowStart) continue;
    const rawWindow = lines.slice(i, Math.min(lines.length, i + 45));
    const actionRowIdx = rawWindow.findIndex((l) => /<ActionRow\b/.test(l));
    const windowLines =
      actionRowIdx > 0 ? rawWindow.slice(0, actionRowIdx) : rawWindow;
    const windowText = windowLines.join("\n");
    const actionMatches = [...windowText.matchAll(/<Action\b[\s\S]*?\/>/g)];
    if (actionMatches.length >= 2) {
      const titles = actionMatches.map((m) => {
        const t = m[0].match(/title=(?:"([^"]+)"|\{([^}]+)\})/);
        return t ? (t[1] ?? t[2]) : "(dynamic)";
      });
      // Single-character stepper controls ("−", "+") intentionally stay inline.
      if (titles.every((t) => t.length <= 1)) continue;
      const usesActionRow = /<ActionRow\b/.test(
        lines.slice(Math.max(0, i - 3), i + 2).join("\n"),
      );
      const hasResponsiveStack =
        /fontScale|stack|ActionRow|flexWrap:\s*["']wrap["']/.test(
          lines.slice(Math.max(0, i - 4), i + 12).join("\n"),
        );
      if (!usesActionRow) {
        findings.push({
          kind: "multi-action-row",
          file,
          line: i + 1,
          actionCount: actionMatches.length,
          titles,
          hasResponsiveStack,
          hasSingleLine: actionMatches.every((m) => /singleLine/.test(m[0])),
        });
      }
    }
  }
  return findings;
}

function findUnwrappedActionCalls(file, text) {
  const findings = [];
  const regex = /<Action\b([\s\S]*?)\/>/g;
  for (const match of text.matchAll(regex)) {
    const attrs = match[1];
    const line = lineNumberAt(text, match.index ?? 0);
    const titleMatch = attrs.match(/title=(?:"([^"]+)"|\{([^}]+)\})/);
    const title = titleMatch ? (titleMatch[1] ?? titleMatch[2]) : "(dynamic)";
    const charLen = titleMatch?.[1]?.length ?? 0;
    const hasCompact = /size=["']compact["']/.test(attrs);
    const hasSingleLine = /singleLine/.test(attrs);
    findings.push({
      file,
      line,
      title,
      charLen,
      hasCompact,
      hasSingleLine,
    });
  }
  return findings;
}

function findLargeFixedWidthOrPadding(file, text) {
  const findings = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const widthMatch = line.match(/\b(?:minWidth|width):\s*(\d+)\b/);
    if (widthMatch && Number(widthMatch[1]) >= 140) {
      findings.push({
        kind: "fixed-width",
        file,
        line: i + 1,
        snippet: line.trim(),
      });
    }
    const padMatch = line.match(/\bpaddingHorizontal:\s*(\d+)\b/);
    if (padMatch && Number(padMatch[1]) >= 20) {
      findings.push({
        kind: "wide-padding-horizontal",
        file,
        line: i + 1,
        snippet: line.trim(),
      });
    }
  }
  return findings;
}

const files = ROOTS.flatMap(walk);
const multiActionRows = [];
const allActions = [];
const widthAndPadding = [];

for (const abs of files) {
  const rel = relative(process.cwd(), abs);
  const text = readFileSync(abs, "utf8");
  multiActionRows.push(...findMultiActionRows(rel, text));
  allActions.push(...findUnwrappedActionCalls(rel, text));
  widthAndPadding.push(...findLargeFixedWidthOrPadding(rel, text));
}

const report = {
  summary: {
    filesScanned: files.length,
    totalActions: allActions.length,
    multiActionRows: multiActionRows.length,
    multiActionRowsWithoutResponsiveStack: multiActionRows.filter(
      (r) => !r.hasResponsiveStack,
    ).length,
    fixedWidthsGe140: widthAndPadding.filter((x) => x.kind === "fixed-width")
      .length,
    widePaddingGe20: widthAndPadding.filter(
      (x) => x.kind === "wide-padding-horizontal",
    ).length,
  },
  multiActionRows,
  widthAndPadding,
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("=== Responsive Layout Static Audit ===");
  console.log(JSON.stringify(report.summary, null, 2));
  console.log("\n--- Multi-Action Rows ---");
  for (const r of multiActionRows) {
    console.log(
      `${r.file}:${r.line} [${r.actionCount} actions] stack=${r.hasResponsiveStack} singleLine=${r.hasSingleLine} titles=${JSON.stringify(r.titles)}`,
    );
  }
  console.log("\n--- Fixed Width >= 140 / paddingHorizontal >= 20 ---");
  for (const item of widthAndPadding) {
    console.log(`${item.file}:${item.line} (${item.kind}) ${item.snippet}`);
  }
}

if (
  process.argv.includes("--check") &&
  report.summary.multiActionRowsWithoutResponsiveStack > 0
) {
  process.exit(1);
}
