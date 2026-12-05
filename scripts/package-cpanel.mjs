import { spawnSync } from "node:child_process";
import { accessSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = new URL("../.output/", import.meta.url);
const outputPath = fileURLToPath(output);
const archiveName = "reckomedia-cpanel.zip";

function run(command, args, { env = process.env, cwd = root } = {}) {
  const result = spawnSync(command, args, { cwd, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(process.execPath, [process.env.npm_execpath, "run", "build"], {
  env: { ...process.env, NITRO_PRESET: "node-server" },
});

accessSync(new URL("server/index.mjs", output));
writeFileSync(
  new URL("start.js", output),
  'import("./server/index.mjs").catch((error) => {\n  console.error(error);\n  process.exitCode = 1;\n});\n',
);

// tar.exe on Windows (libarchive/bsdtar) misparses an absolute path starting with a drive
// letter (e.g. "G:\...") as a remote "host:path" archive spec — both for -C and for the -f
// filename itself. Run with cwd already set to the output directory and use only relative
// paths so no argument ever looks like "G:something" to tar, on any OS.
run("tar.exe", ["-a", "-cf", archiveName, "start.js", "server", "public"], { cwd: outputPath });
console.log(`Upload .output/${archiveName} to your cPanel application root.`);
