const socket = io();

const joinForm = document.getElementById("join-form");
const joinError = document.getElementById("join-error");
const usernameInput = document.getElementById("username");
const roomInput = document.getElementById("room");

const chatSection = document.getElementById("chat-section");
const roomName = document.getElementById("room-name");
const userList = document.getElementById("user-list");
const messages = document.getElementById("messages");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const leaveRoomButton = document.getElementById("leave-room");

let currentRoom = null;

function appendSystemMessage(text) {
  const messageEl = document.createElement("div");
  messageEl.className = "system";
  messageEl.textContent = text;
  messages.appendChild(messageEl);
  messages.scrollTop = messages.scrollHeight;
}

function appendChatMessage({ username, message, time }) {
  const messageEl = document.createElement("div");
  messageEl.className = "message";
  messageEl.innerHTML = `<strong>${username}</strong>${message}<div class="time">${time}</div>`;
  messages.appendChild(messageEl);
  messages.scrollTop = messages.scrollHeight;
}

joinForm.addEventListener("submit", (event) => {
  event.preventDefault();
  joinError.textContent = "";

  const username = usernameInput.value.trim();
  const room = roomInput.value.trim();

  if (!username || !room) {
    joinError.textContent = "Please enter both username and room.";
    return;
  }

  socket.emit("join-room", { username, room });
  currentRoom = room;
  roomName.textContent = room;
  chatSection.classList.remove("hidden");
  joinForm.closest("section").classList.add("hidden");
  messages.innerHTML = "";
});

messageForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = messageInput.value.trim();
  if (!message) return;
  socket.emit("send-message", message);
  messageInput.value = "";
});

leaveRoomButton.addEventListener("click", () => {
  window.location.reload();
});

socket.on("join-error", (text) => {
  joinError.textContent = text;
});

socket.on("system-message", (text) => {
  appendSystemMessage(text);
});

socket.on("chat-message", (payload) => {
  appendChatMessage(payload);
});

socket.on("room-users", (users) => {
  userList.innerHTML = "";
  users.forEach((user) => {
    const li = document.createElement("li");
    li.textContent = user;
    userList.appendChild(li);
  });
});
