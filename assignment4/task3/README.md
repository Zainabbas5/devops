# Task 3 - Guestbook Application with Ingress

## Objective
Deploy the official Kubernetes "PHP Guestbook with Redis" tutorial application and expose it using an Ingress resource.

Reference: https://kubernetes.io/docs/tutorials/stateless-application/guestbook/

## 1. Deploy Redis Leader
```bash
kubectl apply -f https://k8s.io/examples/application/guestbook/redis-leader-deployment.yaml
kubectl apply -f https://k8s.io/examples/application/guestbook/redis-leader-service.yaml
```

## 2. Deploy Redis Follower (replicas)
```bash
kubectl apply -f https://k8s.io/examples/application/guestbook/redis-follower-deployment.yaml
kubectl apply -f https://k8s.io/examples/application/guestbook/redis-follower-service.yaml
```

## 3. Deploy Frontend
```bash
kubectl apply -f https://k8s.io/examples/application/guestbook/frontend-deployment.yaml
kubectl apply -f https://k8s.io/examples/application/guestbook/frontend-service.yaml
```
Note: The frontend Service was created as ClusterIP (instead of the tutorial's default LoadBalancer option) since the application is exposed via Ingress.

## 4. Expose via Ingress
Manifest: `guestbook-ingress.yaml` (in this folder)
```bash
kubectl apply -f guestbook-ingress.yaml
```
This creates an Ingress resource (`guestbook-ingress`) routing host `guestbook.local` to the `frontend` Service on port 80, using the Nginx Ingress Controller deployed in Task 2.

## 5. Access
```bash
echo "<node-ip> guestbook.local" | sudo tee -a /etc/hosts
```
Since the Nginx Ingress Controller Service is of type LoadBalancer (pending external IP on bare-metal), it was accessed via its NodePort:
```bash
kubectl get svc -n nginx-ingress   # note the NodePort for port 80
curl http://guestbook.local:<nodeport>
```
Or via browser: `http://guestbook.local:<nodeport>`

## Verification
```bash
kubectl get deployments
kubectl get pods
kubectl get svc
kubectl get ingress
```

## Result
Guestbook application deployed successfully (Redis leader + 2 followers + 3 frontend replicas), accessible via Ingress hostname `guestbook.local`. Messages submitted through the web UI are stored in Redis and displayed back, confirming full end-to-end functionality.
