// App State
let notes = [];
let currentNoteId = null;
let deleteNoteId = null;
let theme = "light";
let saveTimeout = null;

// Initialize
function init() {
  loadFromLocalStorage();
  loadTheme();
  renderNotesList();
  attachEventListeners();
}

// LocalStorage functions
function loadFromLocalStorage() {
  const stored = localStorage.getItem("notes");
  if (stored) {
    notes = JSON.parse(stored);
  }
}

function saveToLocalStorage() {
  localStorage.setItem("notes", JSON.stringify(notes));
}

function loadTheme() {
  const stored = localStorage.getItem("theme");
  if (stored) {
    theme = stored;
    document.body.className = theme;
    updateThemeIcon();
  }
}

function saveTheme() {
  localStorage.setItem("theme", theme);
}

// Theme functions
function toggleTheme() {
  theme = theme === "light" ? "dark" : "light";
  document.body.className = theme;
  saveTheme();
  updateThemeIcon();
}

function updateThemeIcon() {
  document.getElementById("themeToggle").textContent =
    theme === "light" ? "🌙" : "☀️";
}

// Note functions
function createNote() {
  const note = {
    id: Date.now(),
    content: "",
    createdAt: Date.now(),
    modifiedAt: Date.now(),
  };
  notes.unshift(note);
  saveToLocalStorage();
  renderNotesList();
  selectNote(note.id);
}

function deleteNote(id) {
  notes = notes.filter((n) => n.id !== id);
  saveToLocalStorage();
  renderNotesList();
  if (currentNoteId === id) {
    currentNoteId = null;
    renderEditor();
  }
}

function updateNote(id, content) {
  const note = notes.find((n) => n.id === id);
  if (note) {
    note.content = content;
    note.modifiedAt = Date.now();
    saveToLocalStorage();
    renderNotesList();
  }
}

function selectNote(id) {
  currentNoteId = id;
  renderNotesList();
  renderEditor();
}

function getNoteTitle(content) {
  const firstLine = content.split("\n")[0];
  return firstLine.trim() || "Untitled Note";
}

function getNotePreview(content) {
  const lines = content.split("\n");
  const preview = lines.length > 1 ? lines[1] : "";
  return preview.trim().substring(0, 50);
}

function getTimeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

// Render functions
function renderNotesList() {
  const container = document.getElementById("notesList");
  const searchTerm = document.getElementById("searchBox").value.toLowerCase();

  const filteredNotes = notes.filter((note) =>
    note.content.toLowerCase().includes(searchTerm)
  );

  if (filteredNotes.length === 0) {
    container.innerHTML = '<div class="empty-state">No notes found</div>';
    return;
  }

  container.innerHTML = filteredNotes
    .map(
      (note) => `
        <div class="note-item ${
          note.id === currentNoteId ? "active" : ""
        }" data-id="${note.id}">
          <div class="note-item-title">${getNoteTitle(note.content)}</div>
          <div class="note-item-preview">${getNotePreview(note.content)}</div>
          <div class="note-item-time">${getTimeAgo(note.modifiedAt)}</div>
        </div>
      `
    )
    .join("");

  // Attach click listeners
  document.querySelectorAll(".note-item").forEach((item) => {
    item.addEventListener("click", () => {
      selectNote(parseInt(item.dataset.id));
    });
  });
}

function renderEditor() {
  const container = document.getElementById("editor");

  if (!currentNoteId) {
    container.innerHTML = `
          <div class="editor-empty">
            <div class="editor-empty-icon">📄</div>
            <p>Select a note or create a new one</p>
          </div>
        `;
    return;
  }

  const note = notes.find((n) => n.id === currentNoteId);
  if (!note) return;

  container.innerHTML = `
        <div class="note-actions">
          <button class="btn btn-secondary btn-icon" id="exportNoteBtn">Export</button>
          <button class="btn btn-danger btn-icon" id="deleteNoteBtn">Delete</button>
        </div>
        <textarea class="note-textarea" id="noteContent" placeholder="Start typing...">${
          note.content
        }</textarea>
        <div class="note-meta">
          <div>
            <div>Created: ${getTimeAgo(note.createdAt)}</div>
            <div>Modified: ${getTimeAgo(note.modifiedAt)}</div>
          </div>
          <div>${note.content.length} characters</div>
        </div>
      `;

  const textarea = document.getElementById("noteContent");
  textarea.focus();

  textarea.addEventListener("input", (e) => {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      updateNote(currentNoteId, e.target.value);
    }, 500);
  });

  document.getElementById("deleteNoteBtn").addEventListener("click", () => {
    deleteNoteId = currentNoteId;
    document.getElementById("deleteModal").classList.add("active");
  });

  document.getElementById("exportNoteBtn").addEventListener("click", () => {
    exportNote(note);
  });
}

// Export functions
function exportNote(note) {
  const content = `${getNoteTitle(note.content)}\n\nCreated: ${new Date(
    note.createdAt
  ).toLocaleString()}\nModified: ${new Date(
    note.modifiedAt
  ).toLocaleString()}\n\n${note.content}`;
  downloadTextFile(content, `${getNoteTitle(note.content)}.txt`);
}

function exportAllNotes() {
  if (notes.length === 0) {
    alert("No notes to export");
    return;
  }

  const content = notes
    .map((note) => {
      return `${"=".repeat(50)}\n${getNoteTitle(
        note.content
      )}\nCreated: ${new Date(
        note.createdAt
      ).toLocaleString()}\nModified: ${new Date(
        note.modifiedAt
      ).toLocaleString()}\n${"=".repeat(50)}\n\n${note.content}\n\n`;
    })
    .join("\n");

  downloadTextFile(content, "all-notes.txt");
}

function downloadTextFile(content, filename) {
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Event listeners
function attachEventListeners() {
  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("newNoteBtn").addEventListener("click", createNote);
  document
    .getElementById("exportBtn")
    .addEventListener("click", exportAllNotes);
  document
    .getElementById("searchBox")
    .addEventListener("input", renderNotesList);

  // Modal
  document.getElementById("cancelDelete").addEventListener("click", () => {
    document.getElementById("deleteModal").classList.remove("active");
    deleteNoteId = null;
  });

  document.getElementById("confirmDelete").addEventListener("click", () => {
    if (deleteNoteId) {
      deleteNote(deleteNoteId);
      document.getElementById("deleteModal").classList.remove("active");
      deleteNoteId = null;
    }
  });

  // Close modal on outside click
  document.getElementById("deleteModal").addEventListener("click", (e) => {
    if (e.target.id === "deleteModal") {
      document.getElementById("deleteModal").classList.remove("active");
      deleteNoteId = null;
    }
  });
}

// Start the app
init();
