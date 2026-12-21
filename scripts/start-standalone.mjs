import { cpSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const standalone = join(root, ".next", "standalone");
const entry = new URL("../.next/standalone/server.js", import.meta.url);

if (!existsSync(entry)) {
  console.error("Run npm run build before npm start.");
  process.exit(1);
}

process.env.NODE_ENV = "production";
// Load project-level .env files before the generated server changes cwd.
const require = createRequire(import.meta.url);
const requireFromNext = createRequire(require.resolve("next/package.json"));
const { loadEnvConfig } = requireFromNext("@next/env");
loadEnvConfig(root);
process.env.PORT ||= "3001";

// Next.js omits these assets from standalone output; Docker copies them too.
cpSync(join(root, "public"), join(standalone, "public"), { recursive: true });
cpSync(join(root, ".next", "static"), join(standalone, ".next", "static"), { recursive: true });

await import(entry.href);
