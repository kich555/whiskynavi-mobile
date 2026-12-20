import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
const platform = process.argv[2] ?? "android";
if (!["android", "ios"].includes(platform))
  throw new Error("Choose android or ios.");
const maestroBin = join(homedir(), ".maestro", "bin");
const env = {
  ...process.env,
  PATH: [maestroBin, process.env.PATH ?? ""].filter(Boolean).join(delimiter),
};
const available = (command, args) => {
  const result = spawnSync(command, args, { stdio: "pipe", env });
  return !result.error && result.status === 0;
};
const booted = () => {
  const result = spawnSync(
    "xcrun",
    ["simctl", "list", "devices", "booted", "--json"],
    { encoding: "utf8" },
  );
  try {
    return Object.values(JSON.parse(result.stdout).devices)
      .flat()
      .some((device) => device.state === "Booted" && device.isAvailable);
  } catch {
    return false;
  }
};
const checks = {
  node: Number(process.versions.node.split(".")[0]) >= 22,
  maestro: available("maestro", ["--version"]),
  java: available("java", ["-version"]),
  ...(platform === "android"
    ? {
        androidSdk: Boolean(
          process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT,
        ),
        adb: available("adb", ["version"]),
        runningEmulator: available("adb", ["get-state"]),
      }
    : {
        macOS: process.platform === "darwin",
        xcode: available("xcodebuild", ["-version"]),
        bootedSimulator: booted(),
      }),
};
console.log(
  JSON.stringify(
    { platform, ready: Object.values(checks).every(Boolean), checks },
    null,
    2,
  ),
);
if (!Object.values(checks).every(Boolean)) process.exitCode = 1;
