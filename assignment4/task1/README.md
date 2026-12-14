# Task 1 - Single Node Production Cluster (kubeadm v1.32)

## Objective
Create a single-node production Kubernetes cluster using kubeadm version 1.32 on Fedora Linux, following the official kubeadm installation documentation (adapted from Ubuntu/apt instructions to Fedora/dnf).

## Steps Performed

### 1. OS Preparation
```bash
sudo setenforce 0
sudo sed -i 's/^SELINUX=enforcing$/SELINUX=permissive/' /etc/selinux/config
sudo swapoff -a
sudo sed -i '/\sswap\s/s/^/#/' /etc/fstab
sudo systemctl disable --now firewalld
```

### 2. Kernel Modules and Networking
```bash
cat <<EOF2 | sudo tee /etc/modules-load.d/k8s.conf
overlay
br_netfilter
EOF2
sudo modprobe overlay
sudo modprobe br_netfilter

cat <<EOF2 | sudo tee /etc/sysctl.d/k8s.conf
net.bridge.bridge-nf-call-iptables  = 1
net.bridge.bridge-nf-call-ip6tables = 1
net.ipv4.ip_forward                 = 1
EOF2
sudo sysctl --system
```

### 3. Container Runtime (containerd)
```bash
sudo dnf install -y containerd
sudo mkdir -p /etc/containerd
containerd config default | sudo tee /etc/containerd/config.toml
# Set SystemdCgroup = true and grpc server uid/gid = 0 in config.toml
sudo systemctl restart containerd
sudo systemctl enable containerd
```

### 4. Kubernetes Repository and Packages (v1.32)
```bash
cat <<EOF2 | sudo tee /etc/yum.repos.d/kubernetes.repo
[kubernetes]
name=Kubernetes
baseurl=https://pkgs.k8s.io/core:/stable:/v1.32/rpm/
enabled=1
gpgcheck=1
gpgkey=https://pkgs.k8s.io/core:/stable:/v1.32/rpm/repodata/repomd.xml.key
exclude=kubelet kubeadm kubectl cri-tools kubernetes-cni
EOF2

sudo dnf install -y kubelet kubeadm kubectl --setopt=disable_excludes=kubernetes
sudo systemctl enable kubelet
```

### 5. Cluster Initialization
```bash
sudo kubeadm init --pod-network-cidr=10.244.0.0/16 --cri-socket=unix:///run/containerd/containerd.sock
mkdir -p $HOME/.kube
sudo cp -f /etc/kubernetes/admin.conf $HOME/.kube/config
sudo chown $(id -u):$(id -g) $HOME/.kube/config
kubectl taint nodes --all node-role.kubernetes.io/control-plane-
```

### 6. CNI Plugin (Flannel)
```bash
kubectl apply -f https://github.com/flannel-io/flannel/releases/latest/download/kube-flannel.yml
```

## Verification
```bash
kubectl get nodes -o wide
kubectl get pods -A
```

## Result
Single-node cluster running Kubernetes v1.32.13, node in `Ready` state, all system pods (etcd, apiserver, controller-manager, scheduler, kube-proxy, CoreDNS, Flannel) running successfully.

## Notes
- The reference installation doc targeted Ubuntu 24.04 (apt-based); commands were adapted for Fedora 44 (dnf5-based).
- Flannel was used as the CNI plugin instead of Calico (functionally equivalent for pod networking).
