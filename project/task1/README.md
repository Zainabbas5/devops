# Task 1: Dockerize Final Year Project (Lawn Designer Dashboard)

## Objective
Containerize the Lawn Designer Dashboard application (frontend, backend, and database) so it can run consistently in any environment, as a foundation for Kubernetes deployment in Task 2.

## Project Overview
Lawn Designer Dashboard is a full-stack web app for designing gardens/lawns (2D canvas + 3D preview), browsing a climate-based plant catalog, generating cost estimates, and tracking maintenance schedules.

- Frontend: React 19 + Vite + Tailwind CSS, Zustand (state), react-konva (2D canvas), react-three-fiber/drei (3D), react-router-dom, axios.
- Backend: Node.js + Express, JWT auth (jsonwebtoken + bcryptjs), express-validator, helmet, cors, rate-limiting, Groq SDK for AI design suggestions.
- Database: MongoDB (Mongoose ODM).

## What was done
- backend/Dockerfile: single-stage Node 22 Alpine image, installs production dependencies, copies source, runs node server.js. Listens on the port given by the PORT environment variable.
- frontend/Dockerfile: multi-stage build - Stage 1 (Node 22 Alpine) installs dependencies and runs npm run build (Vite production build); Stage 2 (Nginx Alpine) serves the built static files.
- frontend/nginx.conf: Nginx config with an SPA fallback (try_files ... /index.html) so client-side routing (react-router-dom) works correctly on refresh/direct URL access.
- Required backend environment variables: MONGO_URI, JWT_SECRET, PORT (required to start), plus optional JWT_EXPIRE and GROQ_API_KEY (AI suggestions feature). These are supplied via a Kubernetes Secret in Task 2, never committed to the repository.
- The frontend calls the backend via a relative /api base URL (axios.create({ baseURL: '/api' })), so no code changes were needed to support Kubernetes Ingress path-based routing.

## Build & local test commands

    docker build -t lawn-backend:local backend/
    docker build -t lawn-frontend:local frontend/

    docker network create lawn-test-net
    docker run -d --name test-mongo --network lawn-test-net mongo:7
    docker run -d --name test-backend --network lawn-test-net -p 5000:5000 -e PORT=5000 -e MONGO_URI="mongodb://test-mongo:27017/lawn_designer" -e JWT_SECRET="testsecret123" -e JWT_EXPIRE="7d" lawn-backend:local
    curl http://localhost:5000/api/health

    docker run -d --name test-frontend -p 8080:80 lawn-frontend:local
    curl -I http://localhost:8080

## Result
Backend container connected to MongoDB successfully and responded 200 OK with {"status":"OK", ...} on GET /api/health. Frontend container served the built React app via Nginx and responded 200 OK on GET /. Both images build cleanly and run standalone, confirmed before pushing to Docker Hub and deploying to Kubernetes (Task 2).
