import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const executablePath = path.resolve(
  __dirname,
  "../../native/build/keyboard.exe",
);

let keyboardProcess = null;
let responseReader = null;
let pendingResponses = [];

export function startKeyboard() {
  if (keyboardProcess) return;

  const child = spawn(executablePath, [], {
    stdio: ["pipe", "pipe", "inherit"],
  });

  keyboardProcess = child;

  responseReader = readline.createInterface({
    input: child.stdout,
  });

  responseReader.on("line", (line) => {
    const resolve = pendingResponses.shift();
    if (resolve) resolve(line === "OK");
  });

  child.on("error", (error) => {
    console.error("Keyboard process error:", error);
  });

  child.on("close", () => {
    if (keyboardProcess === child) {
      keyboardProcess = null;
      responseReader?.close();
      responseReader = null;
    }

    while (pendingResponses.length > 0) {
      pendingResponses.shift()(false);
    }

    console.log("Native keyboard process closed.");
  });

  console.log("Starting native keyboard process...");
}

export function sendKeyboardCommand(command) {
  if (!keyboardProcess || !keyboardProcess.stdin.writable) {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    pendingResponses.push(resolve);

    keyboardProcess.stdin.write(command + "\n", (error) => {
      if (error) {
        const index = pendingResponses.indexOf(resolve);

        if (index !== -1) {
          pendingResponses.splice(index, 1);
          resolve(false);
        }
      }
    });
  });
}

export async function stopKeyboard() {
  if (!keyboardProcess) return;

  await sendKeyboardCommand("RELEASE_ALL");
  keyboardProcess.stdin.end("EXIT\n");
}
