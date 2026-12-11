const toDoListForm = document.querySelector('.tdlForm');
const itemField = document.querySelector('#itemField');
const itemLists = document.querySelector('.displayItems ul');
const displayItems = document.querySelector('.displayItems');
const logOutBtn = document.querySelector('.logOutBtn');
const editTaskModal = document.querySelector('#editTaskModal');
const editTaskForm = document.querySelector('#editTaskForm');
const editTaskInput = document.querySelector('#editTaskInput');
const taskToast = document.querySelector('#taskToast');
const toastMessage = taskToast.querySelector('.toast-message');
const toastUndo = taskToast.querySelector('.toast-undo');
const toastClose = taskToast.querySelector('.toast-close');
const toastProgress = taskToast.querySelector('.toast-progress span');

let editingTaskIndex = null;
let lastFocusedElement = null;
let pendingDeletion = null;
let toastTimer = null;

document.addEventListener("DOMContentLoaded", () => {
    const currentUser = getCurrentUser();

    if (!currentUser) {
        window.location.href = "./login-signup.html";
        return;
    }

    const userName = document.querySelector(".user_name .userName");
    const profilePanel = document.querySelector(".user_name .profilePanel");
    const names = (currentUser.name || currentUser.username).trim().split(/\s+/).filter(Boolean);
    const shortName = names.length > 1
        ? `${names[0][0]}${names[names.length - 1][0]}`
        : `${names[0]?.[0] || "U"}`;

    profilePanel.textContent = currentUser.name || currentUser.username;
    userName.textContent = shortName.toUpperCase();
    migrateOldTaskKey(currentUser);
    myLists();
});

toDoListForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const itemFieldText = itemField.value.trim();

    if (!itemFieldText) {
        showToast('Type something to add a task.');
        itemField.focus();
        return;
    }

    const currentUser = getCurrentUser();
    if (!currentUser) {
        window.location.href = "./login-signup.html";
        return;
    }

    const userToDoKey = getTaskKey(currentUser);
    const tasks = readTasks(userToDoKey);
    tasks.push({
        id: createId(),
        task: itemFieldText,
        status: "pending",
        createdAt: new Date().toISOString()
    });
    localStorage.setItem(userToDoKey, JSON.stringify(tasks));

    itemField.value = '';
    itemField.focus();
    myLists();
});

function myLists() {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const userToDoKey = getTaskKey(currentUser);
    const taskLists = readTasks(userToDoKey);
    itemLists.innerHTML = "";

    taskLists.forEach((task, index) => {
        const li = document.createElement("li");
        const text = document.createElement("div");
        text.className = `text ${task.status === "completed" ? "done" : ""}`;
        text.textContent = task.task;

        const actions = document.createElement("div");
        actions.className = "list_btn";

        const statusBtn = document.createElement("a");
        statusBtn.href = "#";
        statusBtn.className = `cta_btn status-btn ${task.status === "completed" ? "completed" : "pending"}`;
        statusBtn.dataset.index = index;
        statusBtn.setAttribute("aria-label", "Toggle task status");
        statusBtn.innerHTML = `<span class="taskStatus">${task.status === "completed" ? "Completed" : "Pending"}</span>`;

        const editBtn = document.createElement("a");
        editBtn.href = "#";
        editBtn.className = "cta_btn edit-btn";
        editBtn.dataset.index = index;
        editBtn.setAttribute("aria-label", "Edit task");
        editBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`;

        const deleteBtn = document.createElement("a");
        deleteBtn.href = "#";
        deleteBtn.className = "cta_btn delete-btn";
        deleteBtn.dataset.index = index;
        deleteBtn.setAttribute("aria-label", "Delete task");
        deleteBtn.innerHTML = `<ion-icon name="trash-sharp" aria-hidden="true"></ion-icon>`;

        actions.append(statusBtn, editBtn, deleteBtn);
        li.append(text, actions);
        itemLists.appendChild(li);
    });

    displayItems.style.display = itemLists.querySelector('li') ? "block" : "none";

    document.querySelectorAll('.status-btn').forEach(btn =>
        btn.addEventListener('click', taskStatus)
    );
    document.querySelectorAll('.delete-btn').forEach(btn =>
        btn.addEventListener('click', deleteTask)
    );
    document.querySelectorAll('.edit-btn').forEach(btn =>
        btn.addEventListener('click', editTask)
    );
}

function taskStatus(e) {
    e.preventDefault();
    const currentUser = getCurrentUser();
    const userToDoKey = getTaskKey(currentUser);
    const tasks = readTasks(userToDoKey);
    const index = Number(e.currentTarget.dataset.index);
    if (!tasks[index]) return;

    tasks[index].status = tasks[index].status === "pending" ? "completed" : "pending";
    localStorage.setItem(userToDoKey, JSON.stringify(tasks));
    myLists();
}

function deleteTask(e) {
    e.preventDefault();
    if (pendingDeletion) finalizePendingDeletion();

    const currentUser = getCurrentUser();
    const userToDoKey = getTaskKey(currentUser);
    const tasks = readTasks(userToDoKey);
    const index = Number(e.currentTarget.dataset.index);
    if (!tasks[index]) return;

    pendingDeletion = {
        key: userToDoKey,
        task: tasks[index],
        index
    };
    tasks.splice(index, 1);
    localStorage.setItem(userToDoKey, JSON.stringify(tasks));
    myLists();
    showToast(`Deleted "${pendingDeletion.task.task}"`, true);
}

function editTask(e) {
    e.preventDefault();
    const currentUser = getCurrentUser();
    const userToDoKey = getTaskKey(currentUser);
    const tasks = readTasks(userToDoKey);
    const index = Number(e.currentTarget.dataset.index);
    if (!tasks[index]) return;

    editingTaskIndex = index;
    lastFocusedElement = e.currentTarget;
    editTaskInput.value = tasks[index].task;
    editTaskModal.hidden = false;
    editTaskModal.setAttribute('aria-hidden', 'false');
    editTaskInput.focus();
    editTaskInput.select();
}

editTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const newValue = editTaskInput.value.trim();
    if (!newValue) {
        showToast('Task cannot be empty.');
        editTaskInput.focus();
        return;
    }

    const currentUser = getCurrentUser();
    if (!currentUser || editingTaskIndex === null) return;
    const userToDoKey = getTaskKey(currentUser);
    const tasks = readTasks(userToDoKey);
    if (!tasks[editingTaskIndex]) {
        closeEditModal();
        return;
    }

    tasks[editingTaskIndex].task = newValue;
    localStorage.setItem(userToDoKey, JSON.stringify(tasks));
    closeEditModal();
    myLists();
    showToast('Task updated.');
});

function closeEditModal() {
    editTaskModal.hidden = true;
    editTaskModal.setAttribute('aria-hidden', 'true');
    editingTaskIndex = null;
    if (lastFocusedElement?.isConnected) lastFocusedElement.focus();
}

editTaskModal.addEventListener('click', (e) => {
    if (e.target === editTaskModal) closeEditModal();
});

editTaskModal.querySelector('.modal-cancel').addEventListener('click', closeEditModal);

toastUndo.addEventListener('click', undoDelete);
toastClose.addEventListener('click', () => {
    if (pendingDeletion) finalizePendingDeletion();
    hideToast();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !editTaskModal.hidden) closeEditModal();
});

function showToast(message, canUndo = false) {
    if (pendingDeletion && !canUndo) return;
    clearTimeout(toastTimer);
    toastMessage.textContent = message;
    toastUndo.hidden = !canUndo;
    taskToast.hidden = false;

    toastProgress.style.animation = 'none';
    void toastProgress.offsetWidth;
    if (canUndo) {
        toastProgress.style.animation = 'toast-countdown 10s linear forwards';
        toastTimer = window.setTimeout(finalizePendingDeletion, 10000);
    } else {
        toastProgress.style.animation = 'toast-countdown 2.8s linear forwards';
        toastTimer = window.setTimeout(hideToast, 2800);
    }
}

function undoDelete() {
    if (!pendingDeletion) return;
    clearTimeout(toastTimer);

    const { key, task, index } = pendingDeletion;
    const tasks = readTasks(key);
    tasks.splice(Math.min(index, tasks.length), 0, task);
    localStorage.setItem(key, JSON.stringify(tasks));
    pendingDeletion = null;
    hideToast();
    myLists();
    showToast('Task restored.');
}

function finalizePendingDeletion() {
    pendingDeletion = null;
    hideToast();
}

function hideToast() {
    clearTimeout(toastTimer);
    taskToast.hidden = true;
}

logOutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem("currentUser");
    window.location.href = "./login-signup.html";
});

function createId() {
    return globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("currentUser"));
    } catch {
        localStorage.removeItem("currentUser");
        return null;
    }
}

function getTaskKey(user) {
    return `toDoLists_${user.id || user.username.toLowerCase()}`;
}

function readTasks(key) {
    try {
        const tasks = JSON.parse(localStorage.getItem(key));
        return Array.isArray(tasks) ? tasks : [];
    } catch {
        localStorage.removeItem(key);
        return [];
    }
}

function migrateOldTaskKey(user) {
    const newKey = getTaskKey(user);
    const existingTasks = readTasks(newKey);

    if (existingTasks.length) return;

    const candidateKeys = [
        `toDoLists_${user.username}`,
        `toDoLists_${user.name}`,
        user.email ? `toDoLists_${user.email}` : null,
        user.signUpEmailAddress ? `toDoLists_${user.signUpEmailAddress}` : null
    ].filter(Boolean);

    for (const oldKey of candidateKeys) {
        if (oldKey === newKey) continue;
        const oldTasks = readTasks(oldKey);
        if (oldTasks.length) {
            localStorage.setItem(newKey, JSON.stringify(oldTasks));
            break;
        }
    }

    candidateKeys.forEach(oldKey => {
        if (oldKey !== newKey) localStorage.removeItem(oldKey);
    });
}

const cursor = document.createElement("div");
cursor.classList.add("custom-cursor");
document.body.appendChild(cursor);

let mouseX = 0;
let mouseY = 0;
let cursorX = 0;
let cursorY = 0;
const speed = 0.1;

document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

function animateCursor() {
    cursorX += (mouseX - cursorX) * speed;
    cursorY += (mouseY - cursorY) * speed;
    cursor.style.left = `${cursorX}px`;
    cursor.style.top = `${cursorY}px`;
    requestAnimationFrame(animateCursor);
}

animateCursor();
