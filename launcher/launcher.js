import { spawn } from "child_process";
import path from "path";
import os from "os";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, "..");

const nodePath = path.join(appRoot, "runtime", "node.exe");
const serverPath = path.join(appRoot, "src", "server", "httpServer.js");

let serverProcess;
let shuttingDown = false;

function showAddresses() {
  console.log("\nKeyboard server addresses:");

  const interfaces = os.networkInterfaces();

  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && !entry.internal) {
        console.log(`http://${entry.address}:5000`);
      }
    }
  }

  console.log("\nKeep this window open while using the server.");
}

function startServer() {
  console.log("Starting keyboard server...");

  serverProcess = spawn(nodePath, [serverPath], {
    cwd: appRoot,
    stdio: "inherit",
    windowsHide: false,
  });

  serverProcess.on("error", (error) => {
    console.error("Could not start Node.js:", error.message);
    shutdown(1);
  });

  serverProcess.on("exit", (code) => {
    if (!shuttingDown) {
      console.log(`Server stopped (code ${code}).`);
      shutdown(code || 0);
    }
  });

  showAddresses();
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log("\nClosing application...");

  if (serverProcess && serverProcess.exitCode === null) {
    serverProcess.kill();
  }

  setTimeout(() => process.exit(exitCode), 500);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

startServer();
