import { spawnSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const check = process.argv.includes("--check");
const target = "src/platform/generated/bindings.ts";
const output = check ? "artifacts/bindings-check.ts" : target;
await mkdir("artifacts", { recursive: true });
const result = spawnSync(
  "cargo",
  [
    "run",
    "--locked",
    "--manifest-path",
    "src-tauri/Cargo.toml",
    "--",
    "--export-bindings",
    resolve(output),
  ],
  { stdio: "inherit" },
);
if (result.status !== 0) process.exit(result.status ?? 1);
if (check) {
  const normalize = (text: string) => text.replaceAll("\r\n", "\n");
  if (
    normalize(await readFile(output, "utf8")) !==
    normalize(await readFile(target, "utf8"))
  )
    throw new Error(
      "Rust bindings changed. Run pnpm generate:bindings and commit the generated file.",
    );
}
const metadata = JSON.parse(
  await readFile("config/ui-release.json", "utf8"),
);
const generated = await readFile(output, "utf8");
if (
  !generated.includes(
    `export const PROTOCOL_MAJOR = ${metadata.protocolMajor} as const;`,
  )
)
  throw new Error("config/ui-release.json protocolMajor does not match Rust");
