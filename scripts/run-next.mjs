import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_PORT = 3000;
const DEFAULT_HOST = "0.0.0.0";
const MAX_PORT_ATTEMPTS = 100;

const mode = process.argv[2];
const extraArgs = process.argv.slice(3);

if (mode !== "dev" && mode !== "start") {
  console.error("Usage: node scripts/run-next.mjs <dev|start> [next args...]");
  process.exit(1);
}

function hasFlag(args, names) {
  return args.some((arg) =>
    names.some((name) => arg === name || arg.startsWith(`${name}=`)),
  );
}

function getFlagValue(args, names) {
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (names.includes(arg) && i + 1 < args.length) {
      return args[i + 1];
    }
    for (const name of names) {
      if (arg.startsWith(`${name}=`)) {
        return arg.slice(name.length + 1);
      }
    }
  }
  return undefined;
}

function isPortAvailable(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once("error", () => resolve(false));
    server.listen({ port, host }, () => {
      server.close(() => resolve(true));
    });
  });
}

function getEphemeralPort(host) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once("error", reject);
    server.listen({ port: 0, host }, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close((err) => {
        if (err) reject(err);
        else resolve(port);
      });
    });
  });
}

async function pickPort(host, startPort) {
  for (let offset = 0; offset < MAX_PORT_ATTEMPTS; offset += 1) {
    const candidate = startPort + offset;
    if (candidate > 65535) break;
    if (await isPortAvailable(candidate, host)) {
      return candidate;
    }
  }
  return getEphemeralPort(host);
}

async function main() {
  const hasExplicitHost = hasFlag(extraArgs, ["-H", "--hostname"]);
  const host = hasExplicitHost
    ? getFlagValue(extraArgs, ["-H", "--hostname"]) || DEFAULT_HOST
    : DEFAULT_HOST;

  const hasExplicitPort =
    hasFlag(extraArgs, ["-p", "--port"]) || Boolean(process.env.PORT);

  const nextArgs = [mode];
  if (!hasExplicitHost) {
    nextArgs.push("--hostname", DEFAULT_HOST);
  }

  if (!hasExplicitPort) {
    const selectedPort = await pickPort(host, DEFAULT_PORT);
    if (selectedPort !== DEFAULT_PORT) {
      console.log(
        `Port ${DEFAULT_PORT} is busy; using port ${selectedPort} instead.`,
      );
    }
    nextArgs.push("--port", String(selectedPort));
  }

  nextArgs.push(...extraArgs);

  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const nextBin = path.resolve(scriptDir, "../node_modules/next/dist/bin/next");

  const child = spawn(process.execPath, [nextBin, ...nextArgs], {
    stdio: "inherit",
    env: process.env,
  });

  const forwardSignal = (signal) => {
    if (!child.killed) {
      child.kill(signal);
    }
  };

  process.on("SIGINT", forwardSignal);
  process.on("SIGTERM", forwardSignal);

  child.on("exit", (code, signal) => {
    process.off("SIGINT", forwardSignal);
    process.off("SIGTERM", forwardSignal);
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
