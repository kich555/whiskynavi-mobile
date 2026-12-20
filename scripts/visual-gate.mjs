import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

export const DEFAULT_MAX_DIFF_RATIO = 0.015;
export const DEFAULT_TOP_MASK_RATIO = 0.065;
export const DEFAULT_BOTTOM_MASK_RATIO = 0.035;

/**
 * Compares two PNG buffers while masking dynamic OS chrome (status bar & home indicator).
 */
export function comparePngBuffers(
  baselineBuf,
  actualBuf,
  {
    maxDiffRatio = DEFAULT_MAX_DIFF_RATIO,
    threshold = 0.15,
    topMaskRatio = DEFAULT_TOP_MASK_RATIO,
    bottomMaskRatio = DEFAULT_BOTTOM_MASK_RATIO,
  } = {},
) {
  const baseline = PNG.sync.read(baselineBuf);
  const actual = PNG.sync.read(actualBuf);

  if (baseline.width !== actual.width || baseline.height !== actual.height) {
    return {
      passed: false,
      reason: "dimension-mismatch",
      baselineSize: { width: baseline.width, height: baseline.height },
      actualSize: { width: actual.width, height: actual.height },
      diffPixels: -1,
      comparedPixels: 0,
      diffRatio: 1,
      diffBuffer: null,
    };
  }

  const { width, height } = baseline;
  const topPx = Math.floor(height * topMaskRatio);
  const bottomPx = Math.floor(height * bottomMaskRatio);
  const activeHeight = Math.max(1, height - topPx - bottomPx);

  // Copy buffers only when masking is active so status bar/home indicator never trigger false positives.
  const baseData = new Uint8Array(baseline.data);
  const actData = new Uint8Array(actual.data);
  const rowStride = width * 4;
  if (topPx > 0) {
    const topBytes = topPx * rowStride;
    actData.set(baseData.subarray(0, topBytes), 0);
  }
  if (bottomPx > 0) {
    const startByte = (height - bottomPx) * rowStride;
    actData.set(baseData.subarray(startByte), startByte);
  }

  const diffPng = new PNG({ width, height });
  const diffPixels = pixelmatch(
    baseData,
    actData,
    diffPng.data,
    width,
    height,
    {
      threshold,
      includeAA: false,
    },
  );

  const comparedPixels = width * activeHeight;
  const diffRatio = comparedPixels > 0 ? diffPixels / comparedPixels : 0;
  const passed = diffRatio <= maxDiffRatio;

  return {
    passed,
    reason: passed ? "ok" : "diff-exceeded",
    baselineSize: { width, height },
    actualSize: { width, height },
    diffPixels,
    comparedPixels,
    diffRatio: Number(diffRatio.toFixed(6)),
    maxDiffRatio,
    diffBuffer: passed ? null : PNG.sync.write(diffPng),
  };
}

function listPngFiles(dir, matchSubpath = null) {
  if (!existsSync(dir)) return [];
  const found = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.toLowerCase().endsWith(".png")) {
        if (
          !matchSubpath ||
          full.replaceAll("\\", "/").includes(matchSubpath)
        ) {
          found.push(full);
        }
      }
    }
  };
  walk(dir);
  // Deduplicate by basename keeping the latest sorted path (newest Maestro timestamp dir).
  const byName = new Map();
  for (const file of found.sort()) {
    byName.set(basename(file), file);
  }
  return [...byName.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, file]) => file);
}

/**
 * Evaluates captured native screenshots against committed baselines, or updates baselines.
 */
export function runVisualGate({
  platform,
  captureDir = "artifacts/maestro",
  matchSubpath = "/takeScreenshot/visual/",
  baselineDir = join("e2e/visual-baselines", platform),
  diffDir = join("artifacts/visual-diff", platform),
  updateBaselines = false,
  maxDiffRatio = DEFAULT_MAX_DIFF_RATIO,
  strict = false,
}) {
  const directFiles = listPngFiles(captureDir, matchSubpath);
  const capturedFiles =
    directFiles.length > 0 ? directFiles : listPngFiles(captureDir);
  if (capturedFiles.length === 0) {
    return {
      mode: updateBaselines ? "update" : "compare",
      platform,
      passed: !strict,
      capturedCount: 0,
      results: [],
      message: `No visual screenshots found in ${captureDir}.`,
    };
  }

  if (updateBaselines) {
    mkdirSync(baselineDir, { recursive: true });
    const updated = [];
    for (const file of capturedFiles) {
      const name = basename(file);
      copyFileSync(file, join(baselineDir, name));
      updated.push(name);
    }
    return {
      mode: "update",
      platform,
      passed: true,
      capturedCount: updated.length,
      baselineDir,
      updated,
    };
  }

  mkdirSync(diffDir, { recursive: true });
  const results = [];
  let allPassed = true;

  for (const actualPath of capturedFiles) {
    const name = basename(actualPath);
    const baselinePath = join(baselineDir, name);
    if (!existsSync(baselinePath)) {
      const passed = !strict;
      if (!passed) allPassed = false;
      results.push({
        screen: name,
        passed,
        reason: "missing-baseline",
        baselinePath,
        actualPath,
      });
      continue;
    }

    const comparison = comparePngBuffers(
      readFileSync(baselinePath),
      readFileSync(actualPath),
      { maxDiffRatio },
    );

    let diffPath = null;
    if (!comparison.passed) {
      allPassed = false;
      if (comparison.diffBuffer) {
        diffPath = join(diffDir, name.replace(/\.png$/i, "-diff.png"));
        writeFileSync(diffPath, comparison.diffBuffer);
      }
      copyFileSync(
        actualPath,
        join(diffDir, name.replace(/\.png$/i, "-actual.png")),
      );
    }

    results.push({
      screen: name,
      passed: comparison.passed,
      reason: comparison.reason,
      diffPixels: comparison.diffPixels,
      comparedPixels: comparison.comparedPixels,
      diffRatio: comparison.diffRatio,
      maxDiffRatio,
      diffPath,
    });
  }

  const report = {
    mode: "compare",
    platform,
    passed: allPassed,
    capturedCount: capturedFiles.length,
    baselineDir,
    diffDir,
    maxDiffRatio,
    results,
  };
  writeFileSync(join(diffDir, "report.json"), JSON.stringify(report, null, 2));
  return report;
}
