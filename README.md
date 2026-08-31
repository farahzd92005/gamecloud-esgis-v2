# GameCloud ESGIS v2 - Cluster Kubernetes Kind

## Architecture

| Composant | Image | Port |
|-----------|-------|------|
| Frontend (nginx) | gamecloud-frontend | 8080 |
| Auth API | gamecloud-auth-api | 5001 |
| Quiz API | gamecloud-quiz-api | 3001 |
| Memory API | gamecloud-memory-api | 3002 |
| Pendu API | gamecloud-pendu-api | 5002 |
| Puissance4 API | gamecloud-puissance4-api | 5003 |
| Score API | gamecloud-score-api | 3003 |
| PostgreSQL | postgres:15 | 5432 |
| Redis | redis:7 | 6379 |

## Acces

URL: http://localhost:30080

## Cluster Kind

- Cluster: gamecloud
- Namespace: gamecloud
- 1 worker node
- NodePort: 30080
## Fonctionnalites DevOps (10)

| # | Feature | Manifest | Verification |
|---|---------|----------|-------------|
| 1 | Health Probes | 02-deployments.yaml | kubectl describe pod -n gamecloud |
| 2 | Resource Limits | 02-deployments.yaml | kubectl describe pod -n gamecloud |
| 3 | Horizontal Pod Autoscaler | 04-devops.yaml | kubectl get hpa -n gamecloud |
| 4 | Pod Disruption Budget | 04-devops.yaml | kubectl get pdb -n gamecloud |
| 5 | RBAC | 04-devops.yaml | kubectl auth can-i list pods -n gamecloud --as=system:serviceaccount:gamecloud:gamecloud-operator |
| 6 | Network Policy | 04-devops.yaml | kubectl get networkpolicy -n gamecloud |
| 7 | Pod Security Standards | 04-devops.yaml | kubectl get namespace gamecloud -o yaml |
| 8 | Secrets | 01-secrets.yaml | kubectl get secrets -n gamecloud |
| 9 | ConfigMaps | 01-configmaps.yaml | kubectl get cm -n gamecloud |
| 10 | Metrics Server | metrics-patch.json | kubectl top pods -n gamecloud |

## Structure du projet

gamecloud-esgis-v2/
+-- docker/frontend/    Frontend nginx
+-- services/           APIs Flask
+-- k8s/                Manifests Kubernetes
+-- kind-config.yaml    Config Kind
+-- .gitignore
+-- README.md

## Auteur

Projet ESGIS - Preparation Stage DevOps 2025