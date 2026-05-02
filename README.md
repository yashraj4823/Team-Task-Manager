# Team Task Manager — MERN Stack

A full-stack web app for managing projects, assigning tasks, and tracking progress with role-based access control.

## Features

- **Authentication** — JWT-based signup/login
- **Projects** — Create, edit, delete projects; manage team members
- **Role-Based Access** — Admin (full control) and Member (limited) roles per project
- **Tasks** — Create, assign, update status, set priority & due dates, add tags
- **Dashboard** — Overview of stats, your tasks, and overdue items
- **Kanban Board** — Drag-free board view grouped by status
- **List View** — Tabular task view with inline status updates
- **My Tasks** — All tasks assigned to you across all projects

## Tech Stack

| Layer    | Tech                              |
|----------|-----------------------------------|
| Frontend | React 18, Vite, React Router v6   |
| Backend  | Node.js, Express 4                |
| Database | MongoDB + Mongoose                |
| Auth     | JWT + bcryptjs                    |
| UI       | Custom CSS (no framework)         |

## Project Structure

```
├── backend/
│   ├── models/         # User, Project, Task
│   ├── routes/         # auth, projects, tasks, users
│   ├── middleware/     # JWT auth, project access/role checks
│   ├── utils/          # Token generator
│   └── server.js
└── frontend/
    └── src/
        ├── api/        # Axios instance
        ├── components/ # Layout, modals, badges
        ├── context/    # AuthContext
        └── pages/      # Dashboard, Projects, Tasks, Auth
```

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MONGO_URI and JWT_SECRET
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## API Endpoints

### Auth
| Method | Endpoint            | Description       |
|--------|---------------------|-------------------|
| POST   | /api/auth/register  | Register user     |
| POST   | /api/auth/login     | Login             |
| GET    | /api/auth/me        | Get current user  |

### Projects
| Method | Endpoint                          | Access        |
|--------|-----------------------------------|---------------|
| GET    | /api/projects                     | Member        |
| POST   | /api/projects                     | Any user      |
| GET    | /api/projects/:id                 | Member        |
| PUT    | /api/projects/:id                 | Admin         |
| DELETE | /api/projects/:id                 | Admin         |
| GET    | /api/projects/:id/stats           | Member        |
| POST   | /api/projects/:id/members         | Admin         |
| PUT    | /api/projects/:id/members/:userId | Admin         |
| DELETE | /api/projects/:id/members/:userId | Admin         |

### Tasks
| Method | Endpoint                        | Access                    |
|--------|---------------------------------|---------------------------|
| GET    | /api/tasks/dashboard            | Any user                  |
| GET    | /api/tasks/my                   | Any user                  |
| GET    | /api/tasks/project/:projectId   | Member                    |
| POST   | /api/tasks/project/:projectId   | Member                    |
| GET    | /api/tasks/:id                  | Member                    |
| PUT    | /api/tasks/:id                  | Admin/Assignee/Creator    |
| DELETE | /api/tasks/:id                  | Admin/Creator             |

## Role Permissions

| Action                  | Admin | Member |
|-------------------------|-------|--------|
| Create/edit/delete project | ✅ | ❌ |
| Add/remove members      | ✅    | ❌     |
| Change member roles     | ✅    | ❌     |
| Create tasks            | ✅    | ✅     |
| Assign tasks            | ✅    | ❌     |
| Update task status      | ✅    | ✅ (own) |
| Edit task details       | ✅    | ✅ (own) |
| Delete tasks            | ✅    | ✅ (created) |
