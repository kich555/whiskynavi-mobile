import { spawnSync, spawn } from "node:child_process";
import {
  readdirSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
  cpSync,
  rmSync,
} from "node:fs";
import { homedir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { digestTree, sourceDigest } from "./e2e-cache.mjs";
import { nativeReport } from "./native-report.mjs";
import { loadQaTargetConfig } from "./qa-env.mjs";
import { DEFAULT_MAX_DIFF_RATIO, runVisualGate } from "./visual-gate.mjs";
const args = process.argv.slice(2);
const platform = args[0] && !args[0].startsWith("-") ? args[0] : "android";
if (!["android", "ios"].includes(platform))
  throw new Error("Choose android or ios.");
const buildOnly = args.includes("--build-only");
const rebuild = args.includes("--rebuild");
const visualEnabled = args.includes("--visual");
const updateBaselines = args.includes("--update-baselines");
const visualStrict = args.includes("--visual-strict");
const visualThresholdArg = args
  .find((arg) => arg.startsWith("--visual-threshold="))
  ?.split("=")[1];
const visualMaxDiffRatio = visualThresholdArg
  ? Number(visualThresholdArg)
  : DEFAULT_MAX_DIFF_RATIO;
if (Number.isNaN(visualMaxDiffRatio) || visualMaxDiffRatio < 0)
  throw new Error(`Invalid --visual-threshold=${visualThresholdArg}`);
const buildArch = args.find((arg) => arg.startsWith("--arch="))?.split("=")[1];
if (
  buildOnly &&
  platform === "android" &&
  !["x86_64", "arm64-v8a"].includes(buildArch)
)
  throw new Error(
    "Android build-only requires --arch=x86_64 or --arch=arm64-v8a",
  );
let target = "fixture";
const flowPatterns = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--flow" && args[i + 1]) {
    flowPatterns.push(...args[++i].split(",").filter(Boolean));
  } else if (args[i].startsWith("--flow=")) {
    flowPatterns.push(
      ...args[i].slice("--flow=".length).split(",").filter(Boolean),
    );
  } else if (args[i] === "--target" && args[i + 1]) {
    target = args[++i];
  } else if (args[i].startsWith("--target=")) {
    target = args[i].slice("--target=".length);
  }
}
if (!["fixture", "qa"].includes(target))
  throw new Error(`Unsupported --target=${target}. Choose fixture or qa.`);
const qaConfig = target === "qa" ? loadQaTargetConfig() : null;
const apiBaseUrl = qaConfig ? qaConfig.apiOrigin : "http://127.0.0.1:8787";
const allMaestroFiles = readdirSync("e2e/maestro")
  .filter((name) => name.endsWith(".yaml"))
  .sort()
  .map((name) => `e2e/maestro/${name}`);
const defaultFlows =
  target === "qa"
    ? allMaestroFiles.filter((flow) => flow.startsWith("e2e/maestro/qa-"))
    : allMaestroFiles.filter((flow) => !flow.startsWith("e2e/maestro/qa-"));
const flows = flowPatterns.length
  ? allMaestroFiles.filter((flow) =>
      flowPatterns.some((pattern) => {
        const normalized = pattern.endsWith(".yaml")
          ? pattern
          : `${pattern}.yaml`;
        return (
          flow === pattern ||
          flow === `e2e/maestro/${normalized}` ||
          flow.includes(pattern)
        );
      }),
    )
  : defaultFlows;
if (!buildOnly && !flows.length)
  throw new Error(
    `No Maestro flows matched --flow=${flowPatterns.join(",")}. Available: ${allMaestroFiles.join(", ")}`,
  );
const maestroBin = join(homedir(), ".maestro", "bin");
const env = {
  ...process.env,
  PATH: [maestroBin, process.env.PATH ?? ""].filter(Boolean).join(delimiter),
  APP_VARIANT: "e2e",
  EXPO_PUBLIC_E2E_MODE: "1",
  EXPO_PUBLIC_E2E_TARGET: target,
  EXPO_PUBLIC_API_BASE_URL: apiBaseUrl,
  CI: "1",
  EXPO_NO_DOTENV: "1",
};
const lock = resolve(".e2e-run.lock");
try {
  mkdirSync(lock);
} catch {
  throw new Error(
    "Another local E2E run owns .e2e-run.lock. Wait for it to finish. After a crashed process, inspect owner.json before removing the stale lock.",
  );
}
writeFileSync(
  `${lock}/owner.json`,
  JSON.stringify({
    pid: process.pid,
    platform,
    startedAt: new Date().toISOString(),
  }),
);
const releaseLock = () => rmSync(lock, { recursive: true, force: true });
let activeChild;
async function run(cmd, args, options = {}) {
  activeChild = spawn(cmd, args, {
    stdio: "inherit",
    env,
    detached: process.platform !== "win32",
    ...options,
  });
  const status = await new Promise((done, reject) => {
    activeChild.on("error", reject);
    activeChild.on("exit", done);
  });
  activeChild = undefined;
  if (status !== 0)
    throw new Error(
      `${cmd} failed. Check the toolchain and emulator prerequisites in e2e/README.md.`,
    );
}
function installed(command) {
  const result = spawnSync(command, ["--version"], { stdio: "ignore", env });
  return !result.error && result.status === 0;
}
try {
  if (!buildOnly && !installed("maestro"))
    throw new Error("Maestro CLI is required. See e2e/README.md.");
  if (platform === "android") {
    if (!buildOnly && !installed("adb"))
      throw new Error(
        "Android SDK platform-tools and a running emulator are required.",
      );
    if (!buildOnly) await run("adb", ["get-state"]);
  } else {
    if (process.platform !== "darwin")
      throw new Error("iOS simulator tests require macOS with full Xcode.");
    if (!buildOnly) {
      const devices = spawnSync(
        "xcrun",
        ["simctl", "list", "devices", "booted", "--json"],
        { encoding: "utf8" },
      );
      let available = false;
      try {
        available = Object.values(JSON.parse(devices.stdout).devices)
          .flat()
          .some((device) => device.state === "Booted" && device.isAvailable);
      } catch {}
      if (!available)
        throw new Error("Boot an available iOS simulator before running E2E.");
    }
  }
  if (target === "fixture") {
    const existing = await fetch("http://127.0.0.1:8787/health", {
      signal: AbortSignal.timeout(500),
    }).catch(() => null);
    if (existing)
      throw new Error(
        "Port 8787 is already in use. Stop the existing fixture process first.",
      );
  }
} catch (error) {
  releaseLock();
  throw error;
}
const server =
  target === "fixture"
    ? spawn(process.execPath, ["e2e/fixtures/server.mjs"], {
        stdio: "inherit",
        env,
      })
    : null;
let ready = target !== "fixture";
const startedAt = new Date().toISOString();
let success = false;
let flowReport;
let visualReport = null;
const sourceFingerprint = sourceDigest();
let interrupted = false;
const interrupt = () => {
  interrupted = true;
  server?.kill("SIGTERM");
  if (activeChild) {
    try {
      if (process.platform === "win32") activeChild.kill("SIGTERM");
      else process.kill(-activeChild.pid, "SIGTERM");
    } catch {}
  }
};
process.once("SIGINT", interrupt);
process.once("SIGTERM", interrupt);
const deadline = setTimeout(interrupt, 50 * 60_000);

try {
  if (target === "fixture") {
    for (let i = 0; i < 60; i++) {
      if (server.exitCode !== null)
        throw new Error(
          "Fixture server failed to start; port 8787 must be free.",
        );
      try {
        const response = await fetch("http://127.0.0.1:8787/health");
        if (
          response.ok &&
          (await response.json()).environment === "isolated-fixture"
        ) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((done) => setTimeout(done, 250));
    }
    if (!ready) throw new Error("Fixture server not ready.");
  }
  const cacheSuffix = target === "qa" ? "-qa" : "";
  if (platform === "android") {
    const arch = buildOnly
      ? buildArch
      : spawnSync("adb", ["shell", "getprop", "ro.product.cpu.abi"], {
          encoding: "utf8",
        }).stdout?.trim();
    if (!["x86_64", "arm64-v8a"].includes(arch))
      throw new Error("Unsupported emulator architecture");
    mkdirSync("artifacts/native-build", { recursive: true });
    const apkName = `app-e2e${cacheSuffix}.apk`;
    const apk = `artifacts/native-build/${apkName}`;
    const stampPath = `artifacts/native-build/stamp${cacheSuffix}.json`;
    const input =
      sourceDigest() +
      arch +
      target +
      apiBaseUrl +
      digestTree("scripts", ["native-e2e.mjs"]);
    let cached = false;
    if (!rebuild) {
      try {
        const stamp = JSON.parse(readFileSync(stampPath, "utf8"));
        cached =
          stamp.input === input &&
          stamp.output === digestTree("artifacts/native-build", [apkName]);
      } catch {}
    }
    if (!cached) {
      await run("npx", [
        "expo",
        "prebuild",
        "--platform",
        "android",
        "--no-install",
      ]);
      await run(
        "./gradlew",
        [
          ":app:assembleRelease",
          `-PreactNativeArchitectures=${arch}`,
          "--build-cache",
          "--max-workers=2",
          "--no-daemon",
        ],
        { cwd: resolve("android") },
      );
      copyFileSync(
        "android/app/build/outputs/apk/release/app-release.apk",
        apk,
      );
      writeFileSync(
        stampPath,
        JSON.stringify({
          input,
          output: digestTree("artifacts/native-build", [apkName]),
        }),
      );
    } else
      console.log(
        `Verified unchanged native E2E APK (${target}); reusing build.`,
      );
    if (!buildOnly) {
      if (target === "fixture")
        await run("adb", ["reverse", "tcp:8787", "tcp:8787"]);
      await run("adb", ["install", "-r", apk]);
    }
  } else {
    mkdirSync("artifacts/native-build", { recursive: true });
    const appName = `ios-e2e${cacheSuffix}.app`;
    const appPath = `artifacts/native-build/${appName}`;
    const stampPath = `artifacts/native-build/ios-stamp${cacheSuffix}.json`;
    const input =
      sourceDigest() +
      `ios-sim-${process.arch}` +
      target +
      apiBaseUrl +
      digestTree("scripts", ["native-e2e.mjs"]);
    let cached = false;
    if (!rebuild) {
      try {
        const stamp = JSON.parse(readFileSync(stampPath, "utf8"));
        cached =
          stamp.input === input &&
          stamp.output === digestTree("artifacts/native-build", [appName]);
      } catch {}
    }
    if (!cached) {
      await run("npx", ["expo", "prebuild", "--platform", "ios"]);
      const workspace = readdirSync("ios").find((name) =>
        name.endsWith(".xcworkspace"),
      );
      if (!workspace)
        throw new Error("iOS workspace not found after expo prebuild.");
      const scheme = workspace.replace(/\.xcworkspace$/, "");
      const derived = resolve(
        `artifacts/native-build/ios-derived${cacheSuffix}`,
      );
      const simArch = process.arch === "arm64" ? "arm64" : "x86_64";
      await run("xcodebuild", [
        "-workspace",
        resolve("ios", workspace),
        "-scheme",
        scheme,
        "-configuration",
        "Release",
        "-sdk",
        "iphonesimulator",
        "-derivedDataPath",
        derived,
        `ARCHS=${simArch}`,
        "ONLY_ACTIVE_ARCH=YES",
        "CODE_SIGN_IDENTITY=-",
        "CODE_SIGNING_REQUIRED=NO",
      ]);
      const productsDir = join(
        derived,
        "Build/Products/Release-iphonesimulator",
      );
      const builtApp = readdirSync(productsDir).find((name) =>
        name.endsWith(".app"),
      );
      if (!builtApp)
        throw new Error("Built iOS simulator .app not found after xcodebuild.");
      rmSync(appPath, { recursive: true, force: true });
      cpSync(join(productsDir, builtApp), appPath, { recursive: true });
      writeFileSync(
        stampPath,
        JSON.stringify({
          input,
          output: digestTree("artifacts/native-build", [appName]),
        }),
      );
    } else
      console.log(
        `Verified unchanged native iOS E2E .app (${target}); reusing build.`,
      );
    if (!buildOnly) {
      await run("xcrun", ["simctl", "install", "booted", appPath]);
    }
  }
  mkdirSync("artifacts", { recursive: true });
  if (!buildOnly) {
    rmSync("artifacts/maestro.xml", { force: true });
    rmSync("artifacts/visual-capture", { recursive: true, force: true });
    mkdirSync("artifacts/visual-capture", { recursive: true });
    await run("maestro", [
      "test",
      "-e",
      "APP_ID=com.whiskynavi.mobile.e2e",
      "-e",
      `E2E_TARGET=${target}`,
      "-e",
      `E2E_USER_EMAIL=${qaConfig ? qaConfig.userEmail : "rn@example.test"}`,
      "-e",
      `E2E_USER_PASSWORD=${qaConfig ? qaConfig.userPassword : "mobile-e2e-123"}`,
      "--format",
      "JUNIT",
      "--output",
      "artifacts/maestro.xml",
      "--debug-output",
      "artifacts/maestro-debug",
      "--test-output-dir",
      "artifacts/maestro",
      ...flows,
    ]);
    flowReport = nativeReport(
      readFileSync("artifacts/maestro.xml", "utf8"),
      flows.length,
    );
    if (!flowReport.complete)
      throw new Error(
        "Native report contains missing, failed, or skipped flows.",
      );
    const shouldRunVisualGate =
      visualEnabled ||
      updateBaselines ||
      flows.some((flow) => flow.includes("visual-regression"));
    if (shouldRunVisualGate) {
      visualReport = runVisualGate({
        platform,
        updateBaselines,
        maxDiffRatio: visualMaxDiffRatio,
        strict: visualStrict,
      });
      if (!visualReport.passed) {
        const failedNames = (visualReport.results ?? [])
          .filter((item) => !item.passed)
          .map(
            (item) =>
              `${item.screen} (${item.reason}, diff=${((item.diffRatio ?? 0) * 100).toFixed(2)}%)`,
          )
          .join(", ");
        throw new Error(`Visual regression gate failed: ${failedNames}`);
      }
    }
  }
  if (sourceFingerprint !== sourceDigest())
    throw new Error("Application source changed during the native run.");
  success = true;
} finally {
  mkdirSync("artifacts", { recursive: true });
  writeFileSync(
    "artifacts/native-summary.json",
    JSON.stringify(
      {
        platform,
        target,
        apiOrigin: apiBaseUrl,
        kind: buildOnly ? "build" : "native-e2e",
        startedAt,
        finishedAt: new Date().toISOString(),
        status: success && !interrupted ? "passed" : "failed",
        partial: flowPatterns.length > 0,
        selectedFlows: flows,
        sourceFingerprint,
        flowReport,
        visualReport,
      },
      null,
      2,
    ),
  );
  clearTimeout(deadline);
  process.removeListener("SIGINT", interrupt);
  process.removeListener("SIGTERM", interrupt);
  if (platform === "android" && !buildOnly && target === "fixture")
    spawnSync("adb", ["reverse", "--remove", "tcp:8787"], { stdio: "ignore" });
  server?.kill("SIGTERM");
  releaseLock();
  if (interrupted) process.exitCode = 1;
}
