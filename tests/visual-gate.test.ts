import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PNG } from "pngjs";
import { afterEach, describe, expect, it } from "vitest";
import { comparePngBuffers, runVisualGate } from "../scripts/visual-gate.mjs";

const tempDirs: string[] = [];

function createTempDir() {
  const dir = mkdtempSync(join(tmpdir(), "visual-gate-test-"));
  tempDirs.push(dir);
  return dir;
}

function makeSolidPng(
  width: number,
  height: number,
  rgba: [number, number, number, number],
  mutate?: (png: PNG) => void,
) {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (width * y + x) << 2;
      png.data[idx] = rgba[0];
      png.data[idx + 1] = rgba[1];
      png.data[idx + 2] = rgba[2];
      png.data[idx + 3] = rgba[3];
    }
  }
  mutate?.(png);
  return PNG.sync.write(png);
}

afterEach(() => {
  while (tempDirs.length) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe("native visual regression gate", () => {
  it("passes when images are identical", () => {
    const img = makeSolidPng(100, 200, [20, 20, 20, 255]);
    const result = comparePngBuffers(img, img);
    expect(result.passed).toBe(true);
    expect(result.diffPixels).toBe(0);
    expect(result.diffRatio).toBe(0);
    expect(result.diffBuffer).toBeNull();
  });

  it("ignores dynamic changes in the top status bar and bottom home indicator", () => {
    const baseline = makeSolidPng(100, 200, [20, 20, 20, 255]);
    const actual = makeSolidPng(100, 200, [20, 20, 20, 255], (png) => {
      // Paint bright white in top 5% (status bar clock) and bottom 2% (home indicator)
      for (let y = 0; y < 10; y++) {
        for (let x = 0; x < 100; x++) {
          const idx = (100 * y + x) << 2;
          png.data[idx] = 255;
          png.data[idx + 1] = 255;
          png.data[idx + 2] = 255;
        }
      }
      for (let y = 196; y < 200; y++) {
        for (let x = 0; x < 100; x++) {
          const idx = (100 * y + x) << 2;
          png.data[idx] = 255;
          png.data[idx + 1] = 255;
          png.data[idx + 2] = 255;
        }
      }
    });
    const result = comparePngBuffers(baseline, actual);
    expect(result.passed).toBe(true);
    expect(result.diffPixels).toBe(0);
  });

  it("fails and generates a diff buffer when body layout regresses beyond threshold", () => {
    const baseline = makeSolidPng(100, 200, [20, 20, 20, 255]);
    const broken = makeSolidPng(100, 200, [20, 20, 20, 255], (png) => {
      for (let y = 60; y < 120; y++) {
        for (let x = 20; x < 80; x++) {
          const idx = (100 * y + x) << 2;
          png.data[idx] = 240;
          png.data[idx + 1] = 80;
          png.data[idx + 2] = 40;
        }
      }
    });
    const result = comparePngBuffers(baseline, broken, { maxDiffRatio: 0.015 });
    expect(result.passed).toBe(false);
    expect(result.reason).toBe("diff-exceeded");
    expect(result.diffRatio).toBeGreaterThan(0.1);
    expect(result.diffBuffer).not.toBeNull();
  });

  it("fails immediately on dimension mismatch", () => {
    const a = makeSolidPng(100, 200, [0, 0, 0, 255]);
    const b = makeSolidPng(120, 200, [0, 0, 0, 255]);
    const result = comparePngBuffers(a, b);
    expect(result.passed).toBe(false);
    expect(result.reason).toBe("dimension-mismatch");
  });

  it("updates baselines and then fails on subsequent visual regression with diff artifact", () => {
    const root = createTempDir();
    const captureDir = join(root, "capture");
    const baselineDir = join(root, "baselines");
    const diffDir = join(root, "diff");
    const good = makeSolidPng(100, 200, [18, 18, 18, 255]);
    const bad = makeSolidPng(100, 200, [220, 30, 30, 255]);

    writeFileSync(join(root, "placeholder"), "");
    // Create capture dir via baseline update flow
    const { mkdirSync } = require("node:fs");
    mkdirSync(captureDir, { recursive: true });
    writeFileSync(join(captureDir, "01-home.png"), good);

    const updated = runVisualGate({
      platform: "ios",
      captureDir,
      baselineDir,
      diffDir,
      updateBaselines: true,
    });
    expect(updated.passed).toBe(true);
    expect(existsSync(join(baselineDir, "01-home.png"))).toBe(true);

    const passRun = runVisualGate({
      platform: "ios",
      captureDir,
      baselineDir,
      diffDir,
    });
    expect(passRun.passed).toBe(true);

    writeFileSync(join(captureDir, "01-home.png"), bad);
    const failRun = runVisualGate({
      platform: "ios",
      captureDir,
      baselineDir,
      diffDir,
    });
    expect(failRun.passed).toBe(false);
    expect(existsSync(join(diffDir, "01-home-diff.png"))).toBe(true);
    expect(existsSync(join(diffDir, "report.json"))).toBe(true);
  });
});
