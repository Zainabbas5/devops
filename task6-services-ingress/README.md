# Task 6 - Services and Ingress

## 1. Objective
Expose the web application using ClusterIP, NodePort and Ingress.

## 2. Application Details
- Deployment: web
- Image: zainabbas98/assignment3-web:latest
- Replicas: 3
- Application port: 5000

## 3. Service Configuration

| Service | Type | Service Port | Target Port |
|---|---|---:|---:|
| web-clusterip | ClusterIP | 80 | 5000 |
| web-nodeport | NodePort | 80 | 5000 |

- NodePort: 30090
- Ingress: web-ingress
- Ingress class: nginx
- Host: web.local
- Backend: web-clusterip:80

## 4. Validation Results

| Component | Test result |
|---|---|
| Direct Pod | HTTP 200 OK |
| ClusterIP | HTTP 200 OK |
| NodePort | HTTP 200 OK |
| Ingress | HTTP 200 OK |

All tests were performed from inside the Kubernetes cluster.

## 5. Service Types

| Type | Reachability | Purpose |
|---|---|---|
| ClusterIP | Inside cluster | Internal communication |
| NodePort | Through node IP and port | External testing |
| Ingress | HTTP/HTTPS host and path routing | Web traffic routing |

## 6. Request Flow: Browser -> Ingress -> Service -> Pod

```mermaid
flowchart TD
  B[Browser: web.local] --> IC[NGINX Ingress Controller]
  IC --> S[web-clusterip Service:80]
  S --> P1[Web Pod 1:5000]
  S --> P2[Web Pod 2:5000]
  S --> P3[Web Pod 3:5000]

### Request flow explanation
1. The browser sends a request for `web.local`.
2. The NGINX Ingress Controller receives the request.
3. The Ingress rule forwards it to `web-clusterip` on port 80.
4. The Service forwards the request to one of the available web Pods on port 5000.
5. The application response returns to the browser through the Ingress.

## 7. Screenshots
The following evidence should be included with the assignment report:

- ClusterIP validation (HTTP 200 OK)
- NodePort validation (HTTP 200 OK)
- Ingress validation (HTTP 200 OK)
- Ingress configuration
- Service endpoints
- Request flow diagram

## 8. Conclusion
The application was successfully exposed using ClusterIP, NodePort and Ingress. All three service access methods returned HTTP 200 OK during testing from inside the Kubernetes cluster.

