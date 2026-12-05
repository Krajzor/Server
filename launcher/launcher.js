import { spawn } from "child_process";
import path from "path";
import readline from "readline";
import { fileURLToPath } from "url";
import { existsSync } from "fs";
import { writeFileSync } from "fs";
import { randomBytes } from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, "..");

const bundledNode = path.join(appRoot, "runtime", "node.exe");

const nodePath = existsSync(bundledNode) ? bundledNode : process.execPath;
const cloudflaredPath = path.join(
  appRoot,
  "vendor",
  "cloudflared",
  "cloudflared.exe",
);
const serverPath = path.join(appRoot, "src", "server", "httpServer.js");

let serverProcess;
let tunnelProcess;
let shuttingDown = false;

function ensureConfig() {
  const envPath = path.join(appRoot, ".env");

  if (!existsSync(envPath)) {
    const password = randomBytes(32).toString("base64url");
    const sessionSecret = randomBytes(48).toString("base64url");

    writeFileSync(
      envPath,
      `APP_PASSWORD=${password}\nSESSION_SECRET=${sessionSecret}\n`,
      { flag: "wx" },
    );

    console.log("\n==================================");
    console.log("FIRST-TIME SETUP");
    console.log("Your login password is:");
    console.log(password);
    console.log("Save this password somewhere safe.");
    console.log("==================================\n");
  }
}

function startServer() {
  console.log("Starting keyboard server...");

  serverProcess = spawn(nodePath, [serverPath], {
    cwd: appRoot,
    stdio: ["ignore", "inherit", "inherit"],
    windowsHide: false,
  });

  serverProcess.on("error", (error) => {
    console.error("Could not start server:", error.message);
    shutdown(1);
  });

  serverProcess.on("exit", (code) => {
    if (!shuttingDown) {
      console.log("Keyboard server stopped.");
      shutdown(code || 0);
    }
  });
}

function startTunnel() {
  console.log("\nStarting Cloudflare Quick Tunnel...");

  tunnelProcess = spawn(
    cloudflaredPath,
    ["tunnel", "--no-autoupdate", "--url", "http://127.0.0.1:5000"],
    {
      cwd: appRoot,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    },
  );

  function readOutput(stream) {
    const lines = readline.createInterface({ input: stream });

    lines.on("line", (line) => {
      const match = line.match(/https:\/\/[a-zA-Z0-9-]+\.trycloudflare\.com/);

      if (match) {
        console.log("\n==================================");
        console.log("REMOTE KEYBOARD URL:");
        console.log(match[0]);
        console.log("==================================");
        console.log("Sign in with your app password.");
        console.log("Keep this window open while connected.\n");
      } else if (line.trim()) {
        console.log("[Cloudflare]", line);
      }
    });
  }

  readOutput(tunnelProcess.stdout);
  readOutput(tunnelProcess.stderr);

  tunnelProcess.on("error", (error) => {
    console.error("Could not start Cloudflare:", error.message);
    shutdown(1);
  });

  tunnelProcess.on("exit", (code) => {
    if (!shuttingDown) {
      console.log("Cloudflare Tunnel stopped:", code);
      shutdown(code || 1);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log("\nClosing application...");

  if (tunnelProcess && tunnelProcess.exitCode === null) {
    tunnelProcess.kill();
  }

  if (serverProcess && serverProcess.exitCode === null) {
    serverProcess.kill();
  }

  setTimeout(() => process.exit(exitCode), 500);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

ensureConfig();
startServer();

setTimeout(() => {
  if (!shuttingDown) startTunnel();
}, 2500);
