# TeamFlow

TeamFlow is a responsive full-stack team task management application built with React, Express, and MySQL.

## Features

- JWT authentication with HttpOnly cookies
- Workspaces and project management
- Project membership and team roles
- Kanban task board with persistent status updates
- Task search and filtering
- Task priorities, deadlines, assignees, and comments
- Real dashboard statistics
- Dockerized development stack

## Stack

- React 19, Vite, React Router, Lucide React
- Node.js 20, Express 5, bcryptjs, mysql2
- MySQL 8
- Docker Compose

## Quick Start

1. Copy environment values:
   `copy .env.example .env`
2. Start the application:
   `docker compose up --build`
3. Open `http://localhost:5173`.

The backend is available at `http://localhost:4000/api` and MySQL at port 3306.

## Demo Accounts

Seeded development password: `password`

- `alex@teamflow.local` - Admin
- `jordan@teamflow.local` - Project Manager
- `sam@teamflow.local` - Member

These credentials are for local development only.

## Environment

Backend variables are defined in `backend/.env.example`. Docker Compose reads `backend/.env` for runtime configuration and root-level values for ports and database setup.

Do not commit real secrets. Override `JWT_SECRET`, database passwords, and credentials before production use.

## Database

The schema is initialized from `backend/database/schema.sql`, followed by `backend/database/seed.sql`. Docker uses a persistent `mysql_data` volume.

Stopping containers preserves data:

```powershell
docker compose down
```

To remove local data and re-seed:

```powershell
docker compose down -v
docker compose up --build
```

## API Overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET/PATCH /api/users/:id`
- `GET/POST/PATCH/DELETE /api/workspaces`
- `GET/POST/DELETE /api/workspaces/:id/members`
- `GET/POST/PATCH/DELETE /api/projects`
- `GET/POST/DELETE /api/projects/:id/members`
- `GET/POST/PATCH/DELETE /api/tasks`
- `GET /api/projects/:id/tasks`
- `GET/POST /api/tasks/:id/comments`
- `PATCH/DELETE /api/comments/:id`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/recent-activity`
- `GET /api/dashboard/upcoming-tasks`

All write and read operations except registration and login require authentication.

## Roles and permissions

Roles are scoped to a workspace or project; there is no global system-admin role. The API authenticates a user with the JWT cookie, then checks that user's membership and role for the requested resource. The workspace selector shows the current workspace and your role.

- **Admin:** manage workspace membership and settings; create projects and manage project members/tasks.
- **Project Manager:** create projects and manage projects/tasks in workspaces where they hold this role.
- **Member:** view their projects, update assigned task status, and comment.

Newly registered users can create a workspace from **Projects → New workspace** and become that workspace's Admin. Only workspace Admins can add workspace members or grant the Admin role. Project creation requires the Admin or Project Manager workspace role.

## Tests

After the stack starts:

```powershell
docker compose exec backend npm test
```

Health, unknown-route, and protected-route checks are included. Database-backed tests require the full Docker stack.
