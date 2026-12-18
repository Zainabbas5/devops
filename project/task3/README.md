# Task 3: GitHub Actions CI/CD Pipeline

## Objective
Automatically build and publish a new Docker image for the Lawn Designer Dashboard whenever a new GitHub Release is created, and automatically deploy that new image to the Kubernetes cluster from Assignment 4, keeping the deployed application always up to date with the latest release.

## What was done
- The actual workflow file lives at the repository root: .github/workflows/lawn-deploy.yml (GitHub only recognizes workflows under .github/workflows at the repo root).
- Trigger: the workflow runs on the `release` event (type `published`), i.e. whenever a new GitHub Release is created on this repository. A `workflow_dispatch` trigger is also enabled for manual testing.
- Job 1 (build-and-push, runs on GitHub-hosted ubuntu-latest runner):
  - Checks out the repository
  - Builds the backend image from project/task1/backend and the frontend image from project/task1/frontend
  - Logs in to Docker Hub using repository Variable DOCKERHUB_USERNAME and repository Secret DOCKERHUB_PASSWORD (never hardcoded in the workflow)
  - Pushes each image with two tags: latest and the release tag name (e.g. v1.0.1)
- Job 2 (deploy, runs on a self-hosted runner):
  - The Fedora VM that hosts the Assignment 4 Kubernetes cluster was registered as a GitHub Actions self-hosted runner (installed as a systemd service, so it is always available) because GitHub's own cloud runners cannot reach a private, local-network Kubernetes cluster.
  - This job runs kubectl rollout restart on the lawn-backend and lawn-frontend Deployments in the lawn-app namespace. Since both Deployments reference the :latest image tag, Kubernetes' default "Always" pull policy means the restarted pods pull the freshly published image automatically.
  - Waits for both rollouts to complete and prints the final running pods as confirmation.

## Result
Creating a new GitHub Release on this repository triggers the workflow end to end: new backend and frontend images are built and pushed to Docker Hub, then the running Kubernetes Deployments are restarted and come back up with the new image, with no manual steps required.
