import "dotenv/config";
import express from "express";
import http from "http";
import session from "express-session";
import { Server } from "socket.io";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

import {
  startKeyboard,
  sendKeyboardCommand,
  stopKeyboard,
} from "../services/keyboardServices.js";

if (!process.env.APP_PASSWORD || !process.env.SESSION_SECRET) {
  throw new Error("APP_PASSWORD and SESSION_SECRET must be set in .env");
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicPath = path.resolve(__dirname, "../../public");

app.set("trust proxy", 1);
app.use(express.json({ limit: "10kb" }));

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: "auto",
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000,
  },
});

app.use(sessionMiddleware);
io.engine.use(sessionMiddleware);

// Serve the login page without requiring authentication.
app.get("/login", (req, res) => {
  res.sendFile(path.join(publicPath, "login.html"));
});

// Limit repeated password attempts.
const attempts = new Map();

app.post("/auth/login", (req, res) => {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const record = attempts.get(ip) || { count: 0, reset: now + 15 * 60 * 1000 };

  if (now > record.reset) {
    record.count = 0;
    record.reset = now + 15 * 60 * 1000;
  }

  if (record.count >= 10) {
    return res
      .status(429)
      .json({ error: "Too many attempts. Try again later." });
  }

  const supplied = Buffer.from(
    typeof req.body.password === "string" ? req.body.password : "",
  );
  const expected = Buffer.from(process.env.APP_PASSWORD);

  const valid =
    supplied.length === expected.length &&
    crypto.timingSafeEqual(supplied, expected);

  if (!valid) {
    record.count++;
    attempts.set(ip, record);
    return res.status(401).json({ error: "Incorrect password" });
  }

  attempts.delete(ip);

  req.session.regenerate((error) => {
    if (error) {
      return res.status(500).json({ error: "Could not create session" });
    }

    req.session.authenticated = true;

    req.session.save((saveError) => {
      if (saveError) {
        return res.status(500).json({ error: "Could not save session" });
      }

      res.json({ success: true });
    });
  });
});

app.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
});

// Protect the web interface and HTTP routes.
app.use((req, res, next) => {
  if (req.session?.authenticated) return next();

  if (req.accepts("html")) return res.redirect("/login");
  return res.status(401).json({ error: "Authentication required" });
});

app.use(express.static(publicPath));

// Protect Socket.IO connections too.
io.use((socket, next) => {
  if (socket.request.session?.authenticated) return next();
  next(new Error("Authentication required"));
});

// Start the native C++ process.
startKeyboard();

io.on("connection", (socket) => {
  console.log("Authenticated phone connected:", socket.id);

  socket.on("key:down", async (code) => {
    if (typeof code !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(code)) {
      return;
    }

    const success = await sendKeyboardCommand(`DOWN ${code}`);
    if (!success) console.error("Could not press key:", code);
  });

  socket.on("key:up", async (code) => {
    if (typeof code !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(code)) {
      return;
    }

    const success = await sendKeyboardCommand(`UP ${code}`);
    if (!success) console.error("Could not release key:", code);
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

async function shutdown() {
  console.log("Shutting down...");
  await stopKeyboard();
  io.close();
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
