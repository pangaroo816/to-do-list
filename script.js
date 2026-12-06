const STORAGE_KEY = "simple_todo_items";
const THEME_STORAGE_KEY = "simple_todo_theme";

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoList = document.getElementById("todo-list");
const remainingCount = document.getElementById("remaining-count");
const emptyState = document.getElementById("empty-state");
const clearCompletedBtn = document.getElementById("clear-completed-btn");
const filterButtons = document.querySelectorAll(".filter-btn");
const dateDisplay = document.getElementById("date-display");
const soundBtn = document.getElementById("sound-btn");
const themeToggleBtn = document.getElementById("theme-toggle-btn");
const themeIcon = themeToggleBtn.querySelector(".theme-icon");
const themeLabel = themeToggleBtn.querySelector(".theme-label");

let audioCtx = null;
let soundFeedbackTimer = null;

let todos = loadTodos();
let currentFilter = "all";

function renderDate() {
    const today = new Date();
    dateDisplay.textContent = today.toLocaleDateString("ko-KR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "long"
    });
}

function loadTodos() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveTodos() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function getFilteredTodos() {
    if (currentFilter === "active") {
        return todos.filter((todo) => !todo.completed);
    }
    if (currentFilter === "completed") {
        return todos.filter((todo) => todo.completed);
    }
    return todos;
}

function render() {
    todoList.innerHTML = "";
    const filtered = getFilteredTodos();

    emptyState.classList.toggle("hidden", filtered.length > 0);

    filtered.forEach((todo) => {
        const li = document.createElement("li");
        li.className = `todo-item${todo.completed ? " completed" : ""}`;

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "todo-checkbox";
        checkbox.checked = todo.completed;
        checkbox.setAttribute("aria-label", `${todo.text} 완료 표시`);
        checkbox.addEventListener("change", () => toggleTodo(todo.id));

        const span = document.createElement("span");
        span.className = "todo-text";
        span.textContent = todo.text;
        span.title = "더블클릭하여 수정";
        span.addEventListener("dblclick", () => startEdit(li, todo));

        const actions = document.createElement("div");
        actions.className = "todo-actions";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "icon-btn";
        editBtn.textContent = "수정";
        editBtn.addEventListener("click", () => startEdit(li, todo));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "icon-btn delete-btn";
        deleteBtn.textContent = "삭제";
        deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

        actions.append(editBtn, deleteBtn);
        li.append(checkbox, span, actions);
        todoList.appendChild(li);
    });

    const activeCount = todos.filter((todo) => !todo.completed).length;
    const completedCount = todos.length - activeCount;

    remainingCount.textContent = `남은 할 일 ${activeCount}개`;
    clearCompletedBtn.disabled = completedCount === 0;
}

function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    todos.unshift({
        id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
        text: trimmed,
        completed: false
    });
    saveTodos();
    render();
}

function toggleTodo(id) {
    todos = todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    saveTodos();
    render();
}

function deleteTodo(id) {
    todos = todos.filter((todo) => todo.id !== id);
    saveTodos();
    render();
}

function startEdit(li, todo) {
    if (li.querySelector(".edit-input")) return;

    const span = li.querySelector(".todo-text");
    const input = document.createElement("input");
    input.type = "text";
    input.className = "edit-input";
    input.value = todo.text;

    let finished = false;
    const commitEdit = () => {
        if (finished) return;
        finished = true;

        const nextText = input.value.trim();
        if (nextText) {
            todos = todos.map((item) =>
                item.id === todo.id ? { ...item, text: nextText } : item
            );
            saveTodos();
        }
        render();
    };

    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            commitEdit();
        } else if (e.key === "Escape") {
            finished = true;
            render();
        }
    });
    input.addEventListener("blur", commitEdit);

    span.replaceWith(input);
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
}

todoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    addTodo(todoInput.value);
    todoInput.value = "";
    todoInput.focus();
});

filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        currentFilter = btn.dataset.filter;
        filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
        render();
    });
});

clearCompletedBtn.addEventListener("click", () => {
    todos = todos.filter((todo) => !todo.completed);
    saveTodos();
    render();
});

function playSound() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
        audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const notes = [523.25, 659.25]; // C5 -> E5

    notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const start = now + idx * 0.08;

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(start);
        osc.stop(start + 0.26);
    });

    soundBtn.classList.add("playing");
    clearTimeout(soundFeedbackTimer);
    soundFeedbackTimer = setTimeout(() => {
        soundBtn.classList.remove("playing");
    }, 220);
}

soundBtn.addEventListener("click", playSound);

function getSavedTheme() {
    try {
        return localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
        return null;
    }
}

function saveTheme(theme) {
    try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
        // ignore storage errors
    }
}

function applyTheme(theme) {
    const isDark = theme === "dark";
    if (isDark) {
        document.documentElement.setAttribute("data-theme", "dark");
    } else {
        document.documentElement.removeAttribute("data-theme");
    }
    themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    themeToggleBtn.setAttribute("aria-label", isDark ? "라이트 모드로 전환" : "다크 모드로 전환");
    themeIcon.textContent = isDark ? "☀️" : "🌙";
    themeLabel.textContent = isDark ? "라이트 모드" : "다크 모드";
}

function initTheme() {
    const saved = getSavedTheme();
    const darkMedia = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
    const initialTheme = saved || (darkMedia && darkMedia.matches ? "dark" : "light");
    applyTheme(initialTheme);

    if (darkMedia && typeof darkMedia.addEventListener === "function") {
        darkMedia.addEventListener("change", (e) => {
            if (!getSavedTheme()) {
                applyTheme(e.matches ? "dark" : "light");
            }
        });
    }
}

themeToggleBtn.addEventListener("click", () => {
    const isCurrentlyDark = document.documentElement.getAttribute("data-theme") === "dark";
    const nextTheme = isCurrentlyDark ? "light" : "dark";
    saveTheme(nextTheme);
    applyTheme(nextTheme);
});

initTheme();
renderDate();
render();
