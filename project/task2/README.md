# Task 2: Deploy to Kubernetes, Expose via Ingress, Add Monitoring

## Objective
Push the Dockerized Lawn Designer Dashboard images to Docker Hub, deploy the full application (frontend, backend, database) to the single-node Kubernetes cluster from Assignment 4, expose it through the Nginx Ingress Controller, and add resource monitoring with a Helm-installed Kube-eagle exporter.

## 2.1 Docker Hub images
- Two public Docker Hub repositories were created: zainabbas98/lawn-designer-backend and zainabbas98/lawn-designer-frontend.
- Images built in Task 1 were tagged and pushed:
      docker tag lawn-backend:local zainabbas98/lawn-designer-backend:latest
      docker tag lawn-frontend:local zainabbas98/lawn-designer-frontend:latest
      docker push zainabbas98/lawn-designer-backend:latest
      docker push zainabbas98/lawn-designer-frontend:latest

## 2.2 Kubernetes deployment (k8s/ folder in this directory)
- A dedicated namespace `lawn-app` was created.
- MongoDB: a PersistentVolume (hostPath, since this bare-metal kubeadm cluster has no StorageClass) + PersistentVolumeClaim + Deployment + Service (mongo-pv-pvc.yaml, mongo-deployment.yaml, mongo-service.yaml), so data survives pod restarts.
- Backend: environment variables (MONGO_URI, JWT_SECRET, JWT_EXPIRE, PORT, GROQ_API_KEY, ALLOWED_ORIGINS) are supplied via a Kubernetes Secret created imperatively with kubectl (never committed to git). Deployment + Service in backend-deployment.yaml / backend-service.yaml, with readiness/liveness probes on /api/health.
- Frontend: Deployment + Service in frontend-deployment.yaml / frontend-service.yaml, serving the built React app via Nginx.
- A CORS bug was found and fixed during testing: the backend originally only allowed requests from http://localhost:5173 (the local dev origin), which caused registration/login to fail with "Error: Not allowed by CORS" once the app was accessed through the cluster's Ingress host. The allowed-origins list was made configurable via an ALLOWED_ORIGINS environment variable (comma-separated), set to the Ingress host in the Secret, and the backend image was rebuilt and redeployed.

## 2.3 Ingress
- ingress.yaml routes a single host (lawndesigner.local) through the existing Nginx Ingress Controller from Assignment 4: path /api goes to the lawn-backend Service, path / goes to the lawn-frontend Service.
- An /etc/hosts entry (10.0.2.15 lawndesigner.local) was added on the node so the Ingress host resolves locally.
- Verified end-to-end: registering an account, logging in, and using the app in the browser via http://lawndesigner.local:32689 (the Ingress Controller's NodePort) all work correctly, confirming frontend -> Ingress -> backend -> MongoDB connectivity.

## 2.4 Monitoring with Kube-eagle (Helm)
- Installed the official Kube-eagle Helm chart (cloudworkz/kube-eagle-helm-chart) into the existing `monitoring` namespace, with pod annotations (prometheus.io/scrape: "true", prometheus.io/port: "8080") so the Prometheus instance from Assignment 4 automatically discovers and scrapes it.
      helm repo add kube-eagle https://raw.githubusercontent.com/cloudworkz/kube-eagle-helm-chart/master
      helm repo update
      helm install kube-eagle kube-eagle/kube-eagle --namespace monitoring -f kube-eagle-values.yaml
- Confirmed via Prometheus's /api/v1/targets that the kube-eagle pod is a healthy scrape target (job: kubernetes-pods, instance: <pod-ip>:8080).
- Imported the official "Kube Eagle" Grafana dashboard (ID 9871) using the existing Grafana instance and Prometheus datasource from Assignment 4, showing live per-pod/per-node CPU and memory requests, limits, and actual usage for the cluster.

## Result
The Lawn Designer Dashboard runs fully inside the Assignment 4 Kubernetes cluster (frontend, backend, MongoDB), is reachable through Nginx Ingress at a single host/path-routed URL, and its resource usage is visible live in Grafana via the Kube-eagle exporter.
