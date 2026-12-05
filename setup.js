import { existsSync, writeFileSync } from "fs";
import { randomBytes } from "crypto";
import { createInterface } from "readline/promises";
import { stdin, stdout } from "process";

const envPath = new URL("./.env", import.meta.url);

if (existsSync(envPath)) {
  console.log("Existing app configuration found.");
  process.exit(0);
}

const rl = createInterface({ input: stdin, output: stdout });

try {
  console.log("First-time setup");
  console.log("Choose a strong, unique password (at least 16 characters).");

  const password = await rl.question("Create password: ");
  const confirmation = await rl.question("Confirm password: ");

  if (password.length < 16 || /[\r\n]/.test(password)) {
    throw new Error("Password must be at least 16 characters.");
  }

  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  const sessionSecret = randomBytes(48).toString("hex");

  writeFileSync(
    envPath,
    `APP_PASSWORD=${JSON.stringify(password)}\nSESSION_SECRET=${JSON.stringify(sessionSecret)}\n`,
    { flag: "wx" },
  );

  console.log("\nSetup complete. Your configuration is saved locally.");
} catch (error) {
  console.error("\nSetup failed:", error.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
