let token = localStorage.getItem("secureConnectToken");
let socket;

const auth = document.getElementById("auth");
const app = document.getElementById("app");
const welcome = document.getElementById("welcome");

async function api(url, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(url, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}

async function signup() {
  try {
    await api("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        username: document.getElementById("username").value,
        email: document.getElementById("email").value,
        password: document.getElementById("password").value
      })
    });
    alert("Signup successful. Now login.");
  } catch (error) {
    alert(error.message);
  }
}

async function login() {
  try {
    const result = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.getElementById("email").value,
        password: document.getElementById("password").value
      })
    });
    token = result.token;
    localStorage.setItem("secureConnectToken", token);
    startApp(result.user);
  } catch (error) {
    alert(error.message);
  }
}

async function loadNotes() {
  const notes = await api("/api/notes");
  document.getElementById("notes").innerHTML = notes.map((note) => `
    <article class="note">
      <h3>${escapeHtml(note.title)}</h3>
      <p>${escapeHtml(note.content)}</p>
      <button onclick="deleteNote('${note.id}')">Delete</button>
    </article>
  `).join("");
}

async function addNote() {
  try {
    await api("/api/notes", {
      method: "POST",
      body: JSON.stringify({
        title: document.getElementById("note-title").value,
        content: document.getElementById("note-content").value
      })
    });
    document.getElementById("note-title").value = "";
    document.getElementById("note-content").value = "";
    await loadNotes();
  } catch (error) {
    alert(error.message);
  }
}

async function deleteNote(id) {
  await api(`/api/notes/${id}`, { method: "DELETE" });
  await loadNotes();
}

function startApp(user) {
  auth.classList.add("hidden");
  app.classList.remove("hidden");
  welcome.textContent = `Welcome, ${user.username}`;
  loadNotes().catch((error) => alert(error.message));

  socket = io({ auth: { token } });
  socket.on("chat message", (message) => {
    const element = document.createElement("div");
    element.className = "message";
    element.textContent = message.system
      ? message.text
      : `${message.username}: ${message.text}`;
    document.getElementById("messages").appendChild(element);
  });
}

function logout() {
  if (socket) socket.disconnect();
  token = null;
  localStorage.removeItem("secureConnectToken");
  auth.classList.remove("hidden");
  app.classList.add("hidden");
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

document.getElementById("signup").addEventListener("click", signup);
document.getElementById("login").addEventListener("click", login);
document.getElementById("logout").addEventListener("click", logout);
document.getElementById("add-note").addEventListener("click", addNote);
document.getElementById("send").addEventListener("click", () => {
  const input = document.getElementById("message");
  if (input.value.trim()) socket.emit("chat message", input.value);
  input.value = "";
});
document.getElementById("message").addEventListener("keydown", (event) => {
  if (event.key === "Enter") document.getElementById("send").click();
});
