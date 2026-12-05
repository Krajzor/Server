import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log("Serving files from:", path.resolve(__dirname, "../../public"));

app.use(express.static(path.resolve(__dirname, "../../public")));

app.post("/button-click", (req, res) => {
  console.log("The button was clicked!");
  res.send("Click received by server");
});

const PORT = 5000;

app.use((req, res) => {
  console.log("404 request:", req.method, req.url);
  res.status(404).send("File or route not found");
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
