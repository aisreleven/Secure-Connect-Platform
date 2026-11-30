require("dotenv").config();

const express = require("express");
const http = require("http");
const path = require("path");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const authRoutes = require("./routes/auth");
const noteRoutes = require("./routes/notes");
const appEvents = require("./utils/appEvents");
const { authenticate, authorize } = require("./middleware/auth");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);

app.get("/api/protected", authenticate, (req, res) => {
  res.json({ message: "Protected route accessed", user: req.user });
});

app.get("/api/admin", authenticate, authorize("admin"), (req, res) => {
  res.json({ message: "Admin area accessed", user: req.user });
});

appEvents.on("userRegistered", (user) => {
  console.log(`User registered: ${user.username}`);
});

appEvents.on("userLoggedIn", (user) => {
  console.log(`User logged in: ${user.username}`);
});

appEvents.on("noteCreated", (note) => {
  console.log(`Note created: ${note.title}`);
});

appEvents.on("noteUpdated", (note) => {
  console.log(`Note updated: ${note.title}`);
});

appEvents.on("noteDeleted", (note) => {
  console.log(`Note deleted: ${note.title}`);
});

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error("Authentication required"));

  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (error) {
    return next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.user.username} (${socket.id})`);
  io.emit("chat message", {
    system: true,
    text: `${socket.user.username} joined the chat`
  });

  socket.on("chat message", (text) => {
    if (typeof text !== "string" || !text.trim()) return;

    const message = {
      id: Date.now().toString(),
      username: socket.user.username,
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    io.emit("chat message", message);
    console.log(`${socket.user.username}: ${message.text}`);
  });

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.user.username}`);
  });
});

server.listen(port, () => {
  console.log(`\nServer running at: http://localhost:${port}`);
  console.log();
});
