const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const roomUsers = new Map();

function addUserToRoom(room, username, socketId) {
  if (!roomUsers.has(room)) {
    roomUsers.set(room, new Map());
  }
  roomUsers.get(room).set(socketId, username);
}

function removeUserFromRoom(room, socketId) {
  if (!roomUsers.has(room)) return null;
  const users = roomUsers.get(room);
  const username = users.get(socketId);
  users.delete(socketId);
  if (users.size === 0) {
    roomUsers.delete(room);
  }
  return username;
}

function listUsers(room) {
  if (!roomUsers.has(room)) return [];
  return Array.from(roomUsers.get(room).values());
}

io.on("connection", (socket) => {
  socket.on("join-room", ({ username, room }) => {
    const trimmedUser = (username || "").trim();
    const trimmedRoom = (room || "").trim();

    if (!trimmedUser || !trimmedRoom) {
      socket.emit("join-error", "Username and room are required.");
      return;
    }

    socket.join(trimmedRoom);
    socket.data.username = trimmedUser;
    socket.data.room = trimmedRoom;

    addUserToRoom(trimmedRoom, trimmedUser, socket.id);

    socket.emit("system-message", `Welcome to ${trimmedRoom}, ${trimmedUser}!`);
    socket.to(trimmedRoom).emit("system-message", `${trimmedUser} joined the room.`);

    io.to(trimmedRoom).emit("room-users", listUsers(trimmedRoom));
  });

  socket.on("send-message", (message) => {
    const trimmed = (message || "").trim();
    if (!trimmed) return;

    const { username, room } = socket.data;
    if (!room || !username) return;

    io.to(room).emit("chat-message", {
      username,
      message: trimmed,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    });
  });

  socket.on("disconnect", () => {
    const { room } = socket.data;
    if (!room) return;

    const username = removeUserFromRoom(room, socket.id);
    if (username) {
      socket.to(room).emit("system-message", `${username} left the room.`);
      io.to(room).emit("room-users", listUsers(room));
    }
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running on http://localhost:${PORT}`);
});
