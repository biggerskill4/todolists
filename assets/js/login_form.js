const profileForm = document.querySelector('form[name=profileForm]');
const profileNameField = document.querySelector('#profileName');
const profileUsernameField = document.querySelector('#profileUsername');
const profileList = document.querySelector('.profileList');

if (profileForm) {
    renderProfiles();

    profileForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = profileNameField.value.trim();
        const username = normalizeUsername(profileUsernameField.value);

        if (!name || !username) {
            alert("Full name and username are required!");
            return;
        }
        if (username.length < 3) {
            alert("Username must be at least 3 characters!");
            return;
        }

        const profiles = readProfiles();
        let profile = profiles.find(item =>
            item.username.toLowerCase() === username.toLowerCase()
        );

        if (profile) {
            profile.name = name;
        } else {
            profile = {
                id: createId(),
                name,
                username
            };
            profiles.push(profile);
        }

        localStorage.setItem("profiles", JSON.stringify(profiles));
        localStorage.setItem("users", JSON.stringify(profiles));
        localStorage.setItem("currentUser", JSON.stringify(profile));
        window.location.href = "./index.html";
    });
}

function renderProfiles() {
    if (!profileList) return;
    profileList.innerHTML = "";

    const profiles = readProfiles();
    if (!profiles.length) {
        const empty = document.createElement("p");
        empty.textContent = "No saved profiles yet.";
        profileList.appendChild(empty);
        return;
    }

    profiles.forEach((profile) => {
        const row = document.createElement("div");
        row.className = "profileOption";

        const openButton = document.createElement("button");
        openButton.type = "button";
        openButton.className = "cta_btn profileOptionInfo";
        openButton.innerHTML = `<strong></strong><span></span>`;
        openButton.querySelector("strong").textContent = profile.name;
        openButton.querySelector("span").textContent = `@${profile.username}`;
        openButton.addEventListener("click", () => {
            localStorage.setItem("currentUser", JSON.stringify(profile));
            window.location.href = "./index.html";
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "cta_btn";
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute("aria-label", `Delete ${profile.name} profile`);
        deleteButton.addEventListener("click", () => {
            if (!window.confirm(`Delete ${profile.name} and their saved to-do list?`)) return;

            const remaining = readProfiles().filter(item => item.id !== profile.id);
            localStorage.setItem("profiles", JSON.stringify(remaining));
            localStorage.setItem("users", JSON.stringify(remaining));
            localStorage.removeItem(`toDoLists_${profile.id}`);
            localStorage.removeItem(`toDoLists_${profile.username}`);

            const currentUser = readJson("currentUser");
            if (currentUser?.id === profile.id) {
                localStorage.removeItem("currentUser");
            }

            renderProfiles();
        });

        row.append(openButton, deleteButton);
        profileList.appendChild(row);
    });
}

function normalizeUsername(value) {
    return value.trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9_-]/g, "")
        .slice(0, 30);
}

function createId() {
    return globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readJson(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        localStorage.removeItem(key);
        return null;
    }
}

function readProfiles() {
    const stored = readJson("profiles");
    if (Array.isArray(stored)) {
        const profiles = normalizeProfiles(stored);
        localStorage.setItem("profiles", JSON.stringify(profiles));
        localStorage.setItem("users", JSON.stringify(profiles));
        return profiles;
    }

    const legacy = readJson("users");
    if (!Array.isArray(legacy)) return [];

    const profiles = legacy
        .filter(user => user.username)
        .map(user => ({
            id: user.id || createId(),
            name: user.name || user.username,
            username: normalizeUsername(user.username)
        }))
        .filter(profile => profile.username);

    if (profiles.length) {
        localStorage.setItem("profiles", JSON.stringify(profiles));
        localStorage.setItem("users", JSON.stringify(profiles));
    }
    return normalizeProfiles(profiles);
}

function normalizeProfiles(profiles) {
    const normalized = [];
    const usernames = new Set();

    profiles.forEach(profile => {
        const username = normalizeUsername(profile.username || profile.name || "");
        if (!profile.name || !username || usernames.has(username)) return;
        usernames.add(username);
        normalized.push({
            id: profile.id || createId(),
            name: profile.name,
            username
        });
    });

    return normalized;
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
