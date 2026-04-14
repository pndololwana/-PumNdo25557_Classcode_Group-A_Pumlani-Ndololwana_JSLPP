// ── Fallback data ─────────────────────────────────────
const initialTasks = [
  { id: 1,  title: "Launch Epic Career 🚀",       description: "Create a killer resume and start applying.",              status: "todo",  board: "Launch Career" },
  { id: 2,  title: "Master JavaScript 💛",         description: "Get comfortable with the fundamentals.",                 status: "doing", board: "Launch Career" },
  { id: 3,  title: "Never Give Up 🏆",             description: "You're almost there — keep pushing!",                   status: "doing", board: "Launch Career" },
  { id: 4,  title: "Conquer React 💻",             description: "Build projects using React.",                            status: "todo",  board: "Launch Career" },
  { id: 5,  title: "Understand Databases 🌐",      description: "Learn SQL and NoSQL fundamentals.",                      status: "todo",  board: "Launch Career" },
  { id: 6,  title: "Crush Frameworks 📋",          description: "Get hands-on with Express and Next.js.",                status: "todo",  board: "Launch Career" },
  { id: 7,  title: "Data Structures 🧠",           description: "Study algorithms and data structures.",                 status: "todo",  board: "Launch Career" },
  { id: 8,  title: "Contribute to Open Source 🌐", description: "Gain practical experience and collaborate with others.",status: "done",  board: "Launch Career" },
  { id: 9,  title: "Explore ES6 Features 🚀",      description: "Deep-dive into modern JavaScript syntax.",               status: "done",  board: "Launch Career" },
  { id: 10, title: "Have fun 🤩",                   description: "Enjoy the journey — coding should be fun!",             status: "done",  board: "Launch Career" },
];

const STORAGE_KEY = "kanban_tasks";

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch (e) { console.warn("localStorage error:", e); }
  return initialTasks;
}

function saveTasks(t) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
}

// ── State ─────────────────────────────────────────────
let tasks      = [];
let detailId   = null;
let dragTaskId = null;
let isDark     = false;

// ── DOM ───────────────────────────────────────────────
const boardEl        = document.getElementById("board");
const loadingEl      = document.getElementById("loadingState");
const errorEl        = document.getElementById("errorState");
const errorMsg       = document.getElementById("errorMessage");

// Add modal
const modalOverlay   = document.getElementById("modalOverlay");
const modalHeading   = document.getElementById("modalHeading");
const taskTitleEl    = document.getElementById("taskTitle");
const taskDescEl     = document.getElementById("taskDescription");
const colSelectEl    = document.getElementById("colSelect");

// Detail modal
const detailOverlay  = document.getElementById("detailOverlay");
const detailTitleIn  = document.getElementById("detailTitleInput");
const detailDescIn   = document.getElementById("detailDescInput");
const detailStatus   = document.getElementById("detailStatus");

// Desktop sidebar
const sidebar        = document.getElementById("sidebar");
const showRibbon     = document.getElementById("showRibbon");
const themeToggle    = document.getElementById("themeToggle");

// Mobile sidebar
const mobileDrop     = document.getElementById("mobileSidebarDropdown");
const mobileBackdrop = document.getElementById("mobileSidebarBackdrop");
const themeToggleMob = document.getElementById("themeToggleMobile");

// ── Init ──────────────────────────────────────────────
async function init() {
  showLoading();
  try {
    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 4000);
    const response   = await fetch("https://jsl-kanban-api.vercel.app/", { signal: controller.signal });
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`Status: ${response.status}`);
    const apiTasks = await response.json();
    tasks = apiTasks.map((t) => ({
      id:          t.id,
      title:       t.title,
      description: t.description,
      status:      t.status,
      board:       t.board ?? "Launch Career",
    }));
    saveTasks(tasks);
  } catch (err) {
    console.warn("API failed, using local data:", err.message);
    tasks = loadTasks();
  }
  showBoard();
  renderBoard();
}

// ── Render ────────────────────────────────────────────
function renderBoard() {
  ["todo", "doing", "done"].forEach((col) => {
    const container = document.getElementById("cards-" + col);
    const countEl   = document.getElementById("count-" + col);
    const colTasks  = tasks.filter((t) => t.status === col);
    container.innerHTML = "";
    colTasks.forEach((task) => container.appendChild(createCard(task)));
    countEl.textContent = `(${colTasks.length})`;
    attachDrop(container, col);
  });
}

function createCard(task) {
  const card      = document.createElement("div");
  card.className  = "card";
  card.dataset.id = task.id;
  card.draggable  = true;
  card.innerHTML  = `
    <div class="card-title">${esc(task.title)}</div>
    ${task.description ? `<div class="card-desc">${esc(task.description)}</div>` : ""}
  `;
  card.addEventListener("click",     () => openDetail(task.id));
  card.addEventListener("dragstart", (e) => {
    dragTaskId = task.id;
    e.dataTransfer.effectAllowed = "move";
    setTimeout(() => (card.style.opacity = "0.4"), 0);
  });
  card.addEventListener("dragend", () => {
    card.style.opacity = "1";
    document.querySelectorAll(".cards").forEach((c) => c.classList.remove("drag-over"));
  });
  return card;
}

// ── Drag & Drop ───────────────────────────────────────
function attachDrop(container, col) {
  container.addEventListener("dragover",  (e) => { e.preventDefault(); container.classList.add("drag-over"); });
  container.addEventListener("dragleave", ()  => container.classList.remove("drag-over"));
  container.addEventListener("drop", (e) => {
    e.preventDefault();
    container.classList.remove("drag-over");
    if (dragTaskId === null) return;
    const task = tasks.find((t) => t.id === dragTaskId);
    if (task && task.status !== col) { task.status = col; saveTasks(tasks); renderBoard(); }
    dragTaskId = null;
  });
}

// ── Add Task Modal ────────────────────────────────────
function openAddModal() {
  modalHeading.textContent = "Add New Task";
  taskTitleEl.value        = "";
  taskDescEl.value         = "";
  colSelectEl.value        = "todo";
  document.getElementById("saveTask").textContent = "Create Task";
  openOverlay(modalOverlay);
  setTimeout(() => taskTitleEl.focus(), 60);
}

function saveTask() {
  const title = taskTitleEl.value.trim();
  if (!title) { taskTitleEl.focus(); return; }
  tasks.push({
    id:          Date.now(),
    title,
    description: taskDescEl.value.trim(),
    status:      colSelectEl.value,
    board:       "Launch Career",
  });
  saveTasks(tasks);
  renderBoard();
  closeOverlay(modalOverlay);
}

// ── Detail / Edit Modal ───────────────────────────────
function openDetail(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  detailId            = id;
  detailTitleIn.value = task.title;
  detailDescIn.value  = task.description || "";
  detailStatus.value  = task.status;
  openOverlay(detailOverlay);
}

function saveDetail() {
  const task = tasks.find((t) => t.id === detailId);
  if (!task) return;
  const title = detailTitleIn.value.trim();
  if (!title) { detailTitleIn.focus(); return; }
  task.title       = title;
  task.description = detailDescIn.value.trim();
  task.status      = detailStatus.value;
  saveTasks(tasks);
  renderBoard();
  closeOverlay(detailOverlay);
}

function deleteTask() {
  if (!confirm("Delete this task? This cannot be undone.")) return;
  tasks = tasks.filter((t) => t.id !== detailId);
  saveTasks(tasks);
  renderBoard();
  closeOverlay(detailOverlay);
}

// ── Theme ─────────────────────────────────────────────
function applyTheme() {
  document.body.classList.toggle("dark", isDark);
  // Sync both toggles
  themeToggle.classList.toggle("dark-mode", isDark);
  themeToggleMob.classList.toggle("dark-mode", isDark);
}

themeToggle.addEventListener("click", () => { isDark = !isDark; applyTheme(); });
themeToggleMob.addEventListener("click", () => { isDark = !isDark; applyTheme(); });

// ── Desktop Sidebar ───────────────────────────────────
document.getElementById("hideBtn").addEventListener("click", () => {
  sidebar.classList.add("collapsed");
  showRibbon.style.display = "block";
});
showRibbon.addEventListener("click", () => {
  sidebar.classList.remove("collapsed");
  showRibbon.style.display = "none";
});

// ── Mobile Sidebar Dropdown ───────────────────────────
function openMobileSidebar() {
  mobileDrop.classList.add("open");
  mobileBackdrop.classList.add("active");
}
function closeMobileSidebar() {
  mobileDrop.classList.remove("open");
  mobileBackdrop.classList.remove("active");
}

document.getElementById("openMobileSidebar").addEventListener("click", openMobileSidebar);
document.getElementById("closeMobileSidebar").addEventListener("click", closeMobileSidebar);
mobileBackdrop.addEventListener("click", closeMobileSidebar);

// ── Overlay helpers ───────────────────────────────────
function openOverlay(el)  { el.classList.add("open"); }
function closeOverlay(el) { el.classList.remove("open"); }

function showLoading() { loadingEl.style.display = ""; errorEl.style.display = "none"; boardEl.style.display = "none"; }
function showBoard()   { loadingEl.style.display = "none"; errorEl.style.display = "none"; boardEl.style.display = ""; }

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Event wiring ──────────────────────────────────────
document.getElementById("openModal").addEventListener("click",       openAddModal);
document.getElementById("openModalMobile").addEventListener("click", openAddModal);
document.getElementById("cancelModal").addEventListener("click",     () => closeOverlay(modalOverlay));
document.getElementById("saveTask").addEventListener("click",        saveTask);
taskTitleEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter")  saveTask();
  if (e.key === "Escape") closeOverlay(modalOverlay);
});
modalOverlay.addEventListener("click", (e) => { if (e.target === modalOverlay) closeOverlay(modalOverlay); });

document.getElementById("closeDetail").addEventListener("click",    () => closeOverlay(detailOverlay));
document.getElementById("saveDetail").addEventListener("click",     saveDetail);
document.getElementById("deleteTaskBtn").addEventListener("click",  deleteTask);
detailOverlay.addEventListener("click", (e) => { if (e.target === detailOverlay) closeOverlay(detailOverlay); });

document.getElementById("retryBtn").addEventListener("click", init);

// ── Start ─────────────────────────────────────────────
init();