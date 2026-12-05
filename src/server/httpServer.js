import express from "express";
import http from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";

import {
  startKeyboard,
  sendKeyboardCommand,
  stopKeyboard,
} from "../services/keyboardServices.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.resolve(__dirname, "../../public")));

app.post("/button-click", (req, res) => {
  console.log("The button was clicked!");
  res.send("Click received by server");
});

// Start the native C++ process.
startKeyboard();

// Handle phone connections.
io.on("connection", (socket) => {
  console.log("Phone connected:", socket.id);

  socket.on("key:down", async (code) => {
    if (typeof code !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(code)) {
      return;
    }

    const success = await sendKeyboardCommand(`DOWN ${code}`);

    if (!success) {
      console.error("Could not press key:", code);
    }
  });

  socket.on("key:up", async (code) => {
    if (typeof code !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(code)) {
      return;
    }

    const success = await sendKeyboardCommand(`UP ${code}`);

    if (!success) {
      console.error("Could not release key:", code);
    }
  });

  socket.on("disconnect", async () => {
    console.log("Phone disconnected:", socket.id);
    await sendKeyboardCommand("RELEASE_ALL");
  });
});

const PORT = 5000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

// Clean up the native process when Node.js shuts down.
process.on("SIGINT", async () => {
  await stopKeyboard();
  server.close(() => process.exit(0));
});
