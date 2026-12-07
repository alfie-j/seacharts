// Builds the static public demo into out/. Route handlers cannot be exported, so the
// api folder is moved aside for the build and always put back afterwards.
import { execSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";

const api = "src/app/api", aside = "scripts/.api-aside";
if (existsSync(aside)) throw new Error(`${aside} exists: restore it to ${api} first.`);
renameSync(api, aside);
try {
  execSync("next build", { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_STATIC: "1" } });
} finally {
  renameSync(aside, api);
}
