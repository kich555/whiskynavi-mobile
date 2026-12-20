import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  existsSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
const cli = resolve("scripts/e2e.mjs");
const nativeCli = resolve("scripts/native-e2e.mjs");
it("refuses concurrent execution without removing the active owner's lock", () => {
  const cwd = mkdtempSync(join(tmpdir(), "navi-e2e-lock-"));
  try {
    mkdirSync(join(cwd, ".e2e-run.lock"));
    writeFileSync(join(cwd, ".e2e-run.lock/owner.json"), "owner-canary");
    const result = spawnSync(process.execPath, [cli, "full"], {
      cwd,
      encoding: "utf8",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Another local E2E run owns");
    expect(readFileSync(join(cwd, ".e2e-run.lock/owner.json"), "utf8")).toBe(
      "owner-canary",
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
it("rejects unknown CLI modes before creating a lock or starting services", () => {
  const cwd = mkdtempSync(join(tmpdir(), "navi-e2e-invalid-"));
  try {
    const result = spawnSync(process.execPath, [cli, "unsupported"], {
      cwd,
      encoding: "utf8",
    });
    expect(result.status).toBe(1);
    expect(existsSync(join(cwd, ".e2e-run.lock"))).toBe(false);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
it("native-e2e refuses concurrent execution without removing the owner lock", () => {
  const cwd = mkdtempSync(join(tmpdir(), "navi-native-lock-"));
  try {
    mkdirSync(join(cwd, "e2e/maestro"), { recursive: true });
    writeFileSync(join(cwd, "e2e/maestro/01-archive.yaml"), "name: test\n");
    mkdirSync(join(cwd, ".e2e-run.lock"));
    writeFileSync(join(cwd, ".e2e-run.lock/owner.json"), "owner-canary");
    const result = spawnSync(process.execPath, [nativeCli, "ios"], {
      cwd,
      encoding: "utf8",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Another local E2E run owns");
    expect(readFileSync(join(cwd, ".e2e-run.lock/owner.json"), "utf8")).toBe(
      "owner-canary",
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
it("native-e2e rejects unknown --flow before creating a lock", () => {
  const cwd = mkdtempSync(join(tmpdir(), "navi-native-flow-"));
  try {
    mkdirSync(join(cwd, "e2e/maestro"), { recursive: true });
    writeFileSync(join(cwd, "e2e/maestro/01-archive.yaml"), "name: test\n");
    const result = spawnSync(
      process.execPath,
      [nativeCli, "ios", "--flow", "does-not-exist"],
      { cwd, encoding: "utf8" },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("No Maestro flows matched");
    expect(existsSync(join(cwd, ".e2e-run.lock"))).toBe(false);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
it("native-e2e rejects production API origin in --target qa mode", () => {
  const cwd = mkdtempSync(join(tmpdir(), "navi-native-qa-prod-"));
  try {
    mkdirSync(join(cwd, "e2e/maestro"), { recursive: true });
    writeFileSync(join(cwd, "e2e/maestro/qa-live-smoke.yaml"), "name: qa\n");
    const result = spawnSync(
      process.execPath,
      [nativeCli, "ios", "--target", "qa"],
      {
        cwd,
        encoding: "utf8",
        env: {
          ...process.env,
          QA_E2E_API_URL: "https://api.whiskynavi.com",
          E2E_USER_EMAIL: "test@example.com",
          E2E_USER_PASSWORD: "secret",
        },
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("QA_TARGET_PROD_REJECTED");
    expect(existsSync(join(cwd, ".e2e-run.lock"))).toBe(false);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
