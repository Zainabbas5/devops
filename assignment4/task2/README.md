# Task 2 - Helm Charts: Ingress, Monitoring, Metrics Server, Grafana

## Objective
Configure the following using Helm charts on the kubeadm cluster:
1. Nginx Ingress Controller as a DaemonSet
2. Monitoring stack (Prometheus)
3. Metrics Server
4. Grafana
5. Import a Kubernetes dashboard from Grafana's official repository, connect it to Prometheus, and display live metrics

## 1. Nginx Ingress Controller (DaemonSet)
```bash
helm repo add nginx-stable https://helm.nginx.com/stable
helm repo update
helm install nginx-ingress nginx-stable/nginx-ingress \
  --namespace nginx-ingress --create-namespace \
  --set controller.kind=daemonset
```
Verification:
```bash
kubectl get daemonset,pods,svc -n nginx-ingress
```

## 2. Monitoring (Prometheus)
Values file: `prometheus-values.yaml` (in this folder)
```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm pull prometheus-community/prometheus --version 31.2.0
helm install prometheus ./prometheus-31.2.0.tgz --namespace monitoring --create-namespace -f prometheus-values.yaml
```
Verification:
```bash
kubectl get pods -n monitoring
```

## 3. Metrics Server
```bash
helm repo add metrics-server https://kubernetes-sigs.github.io/metrics-server/
helm repo update
helm install metrics-server metrics-server/metrics-server \
  --namespace kube-system \
  --set args="{--kubelet-insecure-tls}"
```
Verification:
```bash
kubectl top nodes
kubectl top pods -A
```

## 4. Grafana
Values file: `grafana-values.yaml` (in this folder) - pre-configures a Prometheus datasource automatically.
```bash
helm repo add grafana https://grafana.github.io/helm-charts
helm repo update
helm install grafana grafana/grafana --namespace monitoring -f grafana-values.yaml
```
Access:
```bash
kubectl get pods -n monitoring -l app.kubernetes.io/name=grafana
# Grafana exposed via NodePort 32000
http://<node-ip>:32000
# Username: admin / Password: admin123
```

## 5. Dashboard Import
- In Grafana: Dashboards > Import > entered dashboard ID `1860` (Node Exporter Full, official community dashboard)
- Prometheus datasource (pre-configured, set as default) was used automatically
- Confirmed live CPU, memory, disk, and network metrics displayed on the imported dashboard

## Result
All 4 components running successfully as Helm releases, with the Grafana dashboard displaying real-time metrics sourced from Prometheus/node-exporter.
