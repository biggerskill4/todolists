# To Do Lists

A responsive, browser-local task manager built with HTML, CSS, and JavaScript.

## Features

- Create and switch between multiple profiles
- Use a full name and username for each profile
- Add, edit, complete, and delete tasks
- Keep task lists separate by profile ID
- Migrate legacy localStorage tasks and profiles
- Confirm before deleting profiles or tasks
- Responsive layout with a custom animated cursor

## How It Works

### Profile Data

Profiles are stored in localStorage under `profiles` and `users`:

```json
{
  "id": "generated-profile-id",
  "name": "Subhan Ahmed",
  "username": "subhan"
}
```

The active profile is stored under `currentUser`.

### Task Data

Each profile has an independent key:

```text
toDoLists_<profile-id>
```

Tasks use this shape:

```json
{
  "id": "generated-task-id",
  "task": "Example task",
  "status": "pending",
  "createdAt": "2026-12-11T00:00:00.000Z"
}
```

## Pages

- `index.html` - Task dashboard
- `login-signup.html` - Create or select a local profile

## Technology

- HTML5
- CSS3
- JavaScript
- Browser localStorage
- Ionicons

## Storage and Privacy

This version uses local browser storage only:

- Profiles and tasks stay on the current browser and origin
- Data is not sent to a server
- Data is not encrypted
- Clearing site data deletes profiles and tasks
- Different browsers or devices do not share data
- There is no authentication or password protection

## Local Development

From the project directory:

```powershell
python -m http.server 4173
```

Open `http://localhost:4173/login-signup.html`.

## Future Supabase Migration

The app can later be migrated to Supabase for real-time cross-device synchronization:

- Store profiles and tasks in Supabase tables
- Use Supabase Authentication
- Subscribe to task changes with Postgres Realtime
- Add Row-Level Security policies
- Export/import local data during migration
