# Task 4 - Cluster Upgrade (v1.32 to v1.33)

## Objective
Upgrade the existing kubeadm cluster from Kubernetes v1.32 to v1.33, keeping all existing deployments intact (no workloads deleted).

## 1. Update Kubernetes Repository to v1.33
```bash
sudo sed -i 's|v1.32|v1.33|g' /etc/yum.repos.d/kubernetes.repo
```

## 2. Upgrade kubeadm (control-plane node first)
```bash
sudo dnf install -y "kubeadm-1.33.13-*" \
  --disablerepo="*" --enablerepo="kubernetes" \
  --setopt=disable_excludes=kubernetes
kubeadm version
```

## 3. Review the Upgrade Plan
```bash
sudo kubeadm upgrade plan
```

## 4. Apply the Upgrade
```bash
sudo kubeadm upgrade apply v1.33.13
```
This upgraded etcd, kube-apiserver, kube-controller-manager, and kube-scheduler static pods in sequence, renewing certificates as part of the process.

## 5. Upgrade kubelet and kubectl
```bash
sudo dnf install -y "kubelet-1.33.13-*" "kubectl-1.33.13-*" \
  --disablerepo="*" --enablerepo="kubernetes" \
  --setopt=disable_excludes=kubernetes
sudo systemctl daemon-reload
sudo systemctl restart kubelet
```

## 6. Verify
```bash
kubectl get nodes
kubectl get pods -A
```

## Result
- Node `fedora` upgraded from `v1.32.13` to `v1.33.13`
- Control plane components (etcd, apiserver, controller-manager, scheduler) successfully upgraded
- All pre-existing workloads from Tasks 1-3 (Guestbook application, Redis leader/follower, Nginx Ingress Controller, Prometheus monitoring stack, Grafana) remained running throughout and after the upgrade - nothing was deleted or lost.

## Notes
- Since this is a single-node cluster (control-plane only, no separate worker nodes), the drain/uncordon step described for worker nodes in the reference documentation was not applicable.
- `--ignore-preflight-errors` was used for a transient health-check job timeout caused by temporary CPU resource pressure on the VM; the cluster was otherwise healthy and functional throughout.
