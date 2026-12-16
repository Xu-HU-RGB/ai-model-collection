import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const infraDirectory = path.resolve(scriptDirectory, "..");
const cdkBin = path.join(
  infraDirectory,
  "node_modules",
  "aws-cdk",
  "bin",
  "cdk",
);

if (!existsSync(cdkBin)) {
  console.error("AWS CDK is not installed. Run `npm install` in the infra directory.");
  process.exit(1);
}

const command = process.argv[2] ?? "synth";
const args = [cdkBin, command];
const commandsWithSynthOutput = new Set(["synth", "diff", "deploy"]);

if (commandsWithSynthOutput.has(command)) {
  args.push("--output", path.join(os.tmpdir(), "ai-model-collection-cdk.out"));
}

args.push(...process.argv.slice(3));

const result = spawnSync(process.execPath, args, {
  cwd: infraDirectory,
  stdio: "inherit",
});

process.exit(result.status ?? 1);
