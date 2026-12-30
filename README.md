# BowlMix

BowlMix is a full-stack web app for quick bowl meal inspiration. Users can build a bowl manually or generate bowl ideas from available ingredients, then save favorites for later.

## Live App

- [BowlMix Frontend](https://bowlmix-app.vercel.app/)
- [BowlMix Backend](https://bowlmix-app.onrender.com/)

The backend runs on Render's free tier, so its first request may take 30–60 seconds.

## Demo Account

To explore the private app without registering, [log in](https://bowlmix-app.vercel.app/login) with the shared demo account.

- Email: `demo@email.com`
- Password: `12345678`

Visitors share ingredients and saved bowls on this account. The weekly reset restores three custom ingredients per category and replaces saved bowls with three new suggestions. Profile changes are restricted. Please avoid adding personal information.


<a href="https://bowlmix-app.vercel.app/">
  <img src="assets/bowlmix-demo.gif" alt="BowlMix walkthrough" width="800">
</a>

## MVP Summary

The MVP centers on a lightweight bowl generation experience with two main flows:

- Build Mode for manual bowl creation
- Generate Mode for automatic bowl suggestions

It also includes user accounts, ingredient availability management, saved bowls, and a limited public demo.

## Main Features

- Registration, login, logout, and profile management
- Custom ingredients and per-user availability
- Build Mode with optional AI pairing suggestions and fallback results
- Generate Mode with ingredient locks, exclusions, and three-bowl results
- Bowl fingerprints, editable result names, and saved bowl snapshots
- Public demo with generation and regeneration

## Tech Stack

- Frontend: React, Vite, TypeScript, Bootstrap
- Backend: Python, Flask, Flask-JWT-Extended, Flask-SQLAlchemy
- Database: PostgreSQL
- AI: Gemini, local LM Studio, or mock fallback through a backend-only provider layer

## Architecture Summary

BowlMix follows a decoupled full-stack architecture:

- React/Vite frontend for the interface and routing
- Flask backend for authentication, business logic, and API endpoints
- PostgreSQL for persistent data storage

The frontend communicates with the backend through REST APIs, and the backend owns generation logic and database access.

## Current Project Status

The core MVP flows are implemented across the frontend and backend. Both generation modes, account and ingredient management, saved bowls, and the public demo are connected to the API.

Automated backend tests cover core flows, and frontend type-checking, linting, and production builds are available.

## Project Setup

- [Docker setup](#docker) starts the frontend, backend, and PostgreSQL for local development.
- [Frontend README](frontend/README.md) covers setup, routes, and frontend checks.
- [Backend README](backend/README.md) covers configuration, database setup, API docs, and tests.
- [Product](docs/product.md) describes current user-facing behavior.
- [Architecture](docs/architecture.md) describes how the app is built.
- [Engineering rules](docs/engineering-rules.md) and the [feature specification template](docs/features/template.md) guide incremental development.
- [MVP archive](docs/archive/mvp/) preserves the original PRD, architecture, and UI system.

## Docker

Install Docker, then run these commands from the project root. Copy the example files once. Set your own local database password in `.env` if needed.

```bash
cp .env.example .env
cp backend/.env.example backend/.env
docker compose up --build -d
docker compose exec backend pipenv run upgrade
docker compose exec backend pipenv run command seed-phase-2
```

Open the app at [localhost:5173](http://localhost:5173). The API runs at [localhost:5000](http://localhost:5000), with docs at [localhost:5000/api/docs](http://localhost:5000/api/docs/).

This is a local development setup. To view logs or stop the services, run `docker compose logs -f` or `docker compose down`. Database data stays in a Docker volume. Remove it with `docker compose down --volumes` when you want to erase the local database.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
