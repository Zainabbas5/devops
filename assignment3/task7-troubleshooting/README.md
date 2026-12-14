# Task 7 – Kubernetes Troubleshooting Challenge

## Objective
Identify and fix four intentionally broken Kubernetes configurations. Validate each correction by checking Pod status, Services, and endpoints.

## Workflow
For each issue:
1. Inspect the broken manifest.
2. Identify the configuration problem.
3. Apply the corrected manifest from `fixed/`.
4. Verify the resulting Kubernetes resources.

```bash
kubectl apply -f fixed/
kubectl get pods,svc,endpoints
kubectl describe pod <pod-name>
```

## Troubleshooting Summary

| # | Symptom / Problem | Root Cause | Resolution | Validation |
|---|---|---|---|---|
| 1 | ImagePullBackOff / ErrImagePull | Invalid NGINX image tag | Changed image to nginx:1.27 | Both replicas Running |
| 2 | Service has no endpoints | Wrong Service selector and targetPort | Changed selector to app: app2 and targetPort to 80 | Two Pod IPs shown as endpoints |
| 3 | CreateContainerConfigError | Referenced ConfigMap missing | Created app3-config with GREETING=hello | Pod Running |
| 4 | Pod Pending | Excessive CPU/memory requests and impossible nodeSelector | Reduced requests to 64Mi and 50m; removed nodeSelector | Pod Running |

## Validation Commands

```bash
kubectl get pods -l app=app1
kubectl get pods,svc -l app=app2
kubectl get endpoints app2-svc
kubectl get configmap app3-config
kubectl get pods -l app=app3
kubectl get pods -l app=app4 -o wide
```

## Screenshot Evidence

1. task7-01-image-fix-running.png
2. task7-02-service-endpoints.png
3. task7-03-configmap-fixed.png
4. task7-04-unschedulable-fixed.png

## Conclusion

All four troubleshooting issues were corrected and validated. The Deployments, Pods, ConfigMap, and Service now work with the corrected configurations.
