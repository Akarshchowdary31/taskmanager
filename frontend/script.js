const state = { token: localStorage.getItem("taskManagerToken"), userName: localStorage.getItem("taskManagerName") || "there", tasks: [] };
const $ = (selector) => document.querySelector(selector);
const authView = $("#authView");
const dashboard = $("#dashboard");
const authForm = $("#authForm");
const taskForm = $("#taskForm");
let authMode = "login";

function showMessage(element, message, success = false) {
  element.textContent = message;
  element.classList.toggle("success", success);
}

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong. Please try again.");
  return data;
}

function setLoading(button, loading) {
  button.disabled = loading;
  button.dataset.label ||= button.innerHTML;
  if (loading) button.textContent = "Please wait…";
  else button.innerHTML = button.dataset.label;
}

function setAuthMode(mode) {
  authMode = mode;
  const isRegistering = mode === "register";
  document.querySelectorAll(".tab").forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", active);
  });
  $(".name-field").hidden = !isRegistering;
  $("#registerName").required = isRegistering;
  $("#authTitle").textContent = isRegistering ? "Create your account" : "Welcome back";
  $("#authSubtitle").textContent = isRegistering ? "A clear day starts with a simple list." : "Sign in to pick up where you left off.";
  $("#authSubmit").innerHTML = isRegistering ? "Create account <span aria-hidden=\"true\">→</span>" : "Sign in <span aria-hidden=\"true\">→</span>";
  delete $("#authSubmit").dataset.label;
  $("#authPassword").autocomplete = isRegistering ? "new-password" : "current-password";
  showMessage($("#authMessage"), "");
}

function displayApp() {
  const signedIn = Boolean(state.token);
  authView.hidden = signedIn;
  dashboard.hidden = !signedIn;
  if (signedIn) {
    $("#userGreeting").textContent = `Hello, ${state.userName}`;
    loadTasks();
  }
}

function updateProgress() {
  const complete = state.tasks.filter((task) => task.completed).length;
  const total = state.tasks.length;
  $("#progressText").textContent = `${complete} of ${total} complete`;
  $("#progressBar").style.width = total ? `${(complete / total) * 100}%` : "0%";
  $("#clearCompleted").hidden = complete === 0;
  $("#emptyState").hidden = total !== 0;
}

function renderTasks() {
  const list = $("#taskList");
  const template = $("#taskTemplate");
  list.replaceChildren();
  state.tasks.forEach((task) => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.classList.toggle("is-complete", task.completed);
    item.querySelector("h3").textContent = task.title;
    const description = item.querySelector("p");
    description.textContent = task.description || "No note added";
    item.querySelector(".check-button").setAttribute("aria-label", task.completed ? "Mark task incomplete" : "Mark task complete");
    item.querySelector(".check-button").addEventListener("click", () => updateTask(task, { completed: !task.completed }));
    item.querySelector(".delete-button").addEventListener("click", () => deleteTask(task._id));
    list.append(item);
  });
  updateProgress();
}

async function loadTasks() {
  try {
    const data = await request("/tasks");
    state.tasks = data.tasks || [];
    renderTasks();
  } catch (error) {
    if (/token|access/i.test(error.message)) logout();
    else showMessage($("#taskMessage"), error.message);
  }
}

async function updateTask(task, changes) {
  try {
    const data = await request(`/tasks/${task._id}`, { method: "PUT", body: JSON.stringify(changes) });
    state.tasks = state.tasks.map((current) => current._id === task._id ? data.updatedTask : current);
    renderTasks();
  } catch (error) { showMessage($("#taskMessage"), error.message); }
}

async function deleteTask(id) {
  try {
    await request(`/tasks/${id}`, { method: "DELETE" });
    state.tasks = state.tasks.filter((task) => task._id !== id);
    renderTasks();
  } catch (error) { showMessage($("#taskMessage"), error.message); }
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = $("#authSubmit");
  const name = $("#registerName").value.trim();
  const email = $("#authEmail").value.trim();
  const password = $("#authPassword").value;
  if (authMode === "register" && !name) return showMessage($("#authMessage"), "Please enter your name.");
  if (!email || !$("#authEmail").validity.valid) return showMessage($("#authMessage"), "Please enter a valid email address.");
  if (password.length < 6) return showMessage($("#authMessage"), "Your password must be at least 6 characters.");
  setLoading(submit, true);
  try {
    if (authMode === "register") {
      await request("/register", { method: "POST", body: JSON.stringify({ name, email, password }) });
      setAuthMode("login");
      $("#authEmail").value = email;
      $("#authPassword").value = "";
      showMessage($("#authMessage"), "Account created. You can sign in now.", true);
    } else {
      const data = await request("/login", { method: "POST", body: JSON.stringify({ email, password }) });
      state.token = data.token;
      state.userName = data.user?.name || email.split("@")[0];
      localStorage.setItem("taskManagerToken", state.token);
      localStorage.setItem("taskManagerName", state.userName);
      displayApp();
    }
  } catch (error) { showMessage($("#authMessage"), error.message); }
  finally { setLoading(submit, false); }
});

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = taskForm.querySelector("button");
  const title = $("#taskTitle").value.trim();
  const description = $("#taskDescription").value.trim();
  if (!title) return;
  setLoading(submit, true);
  try {
    const data = await request("/tasks", { method: "POST", body: JSON.stringify({ title, description }) });
    state.tasks.unshift(data.task);
    taskForm.reset();
    showMessage($("#taskMessage"), "Task added to your list.", true);
    renderTasks();
  } catch (error) { showMessage($("#taskMessage"), error.message); }
  finally { setLoading(submit, false); }
});

$("#clearCompleted").addEventListener("click", async () => {
  const completed = state.tasks.filter((task) => task.completed);
  try { await Promise.all(completed.map((task) => request(`/tasks/${task._id}`, { method: "DELETE" }))); state.tasks = state.tasks.filter((task) => !task.completed); renderTasks(); }
  catch (error) { showMessage($("#taskMessage"), error.message); }
});
$("#logoutButton").addEventListener("click", logout);
document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => setAuthMode(tab.dataset.mode)));
function logout() { state.token = null; state.tasks = []; localStorage.removeItem("taskManagerToken"); localStorage.removeItem("taskManagerName"); authForm.reset(); displayApp(); }
$("#todayLabel").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
displayApp();
