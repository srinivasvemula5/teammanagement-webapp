# Development Progress

## Completed
- Inspected the empty workspace and defined the architecture.
- Added Docker Compose, frontend, backend, database, and documentation structure.
- Implemented MySQL relational schema and realistic seed data.
- Implemented JWT cookie authentication, protected routes, workspaces, projects, project members, tasks, comments, and dashboard APIs.
- Implemented responsive React pages for authentication, dashboard, projects, Kanban tasks, team, and settings.
- Added initial health and protected-route backend tests.
- Built and started the Docker stack with MySQL, backend, and frontend containers.
- Verified frontend, backend health endpoint, demo login, protected dashboard data, and project retrieval.
- Corrected the demo password hash in seed data.
- Backend tests pass: 3/3.
- Fixed blank frontend page by enabling the Vite React automatic JSX transform.
- Rebuilt the frontend and verified the login page renders in the browser.
- Added workspace creation from the Projects page and active workspace/role display in the application header.
- Restricted project creation in the UI to Admin/Project Manager roles and hardened server-side role assignment.
- Verified a new workspace returns and lists the creator as Admin; verified Project Manager project creation succeeds, Member creation is denied (403), and Project Managers cannot grant Admin (403).

## Pending / Known limitations
- Run the Docker stack to execute database-backed integration tests.
- Comment administration is limited to comment owners; admin moderation can be expanded on top of the existing role model.
- The initial workspace can be created by registration, but the seeded workspace is created automatically.
- No real email invitation service is configured; users are added by registered email.

## Commands
- `docker compose up --build`
- `docker compose down`
- `docker compose exec backend npm test`
