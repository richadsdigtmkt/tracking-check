#!/usr/bin/env bash
# Despliega competencia-check desde Cloud Shell, sin claves de cuenta de servicio.
# Requiere los secretos dataforseo-login y dataforseo-password en Secret Manager.
# Uso (en Cloud Shell, dentro del repo): bash competencia/deploy-cloudshell.sh
set -euo pipefail
PROJECT="${PROJECT:-teak-instrument-473721-s4}"
REGION="europe-west1"
gcloud config set project "$PROJECT" >/dev/null

# Misma cuenta de servicio de ejecución que tracking-check (o la de Compute por defecto).
gcloud run services describe tracking-check --region "$REGION" --format=json > /tmp/tc.json
SA=$(jq -r '.spec.template.spec.serviceAccountName // empty' /tmp/tc.json)
if [ -z "$SA" ]; then SA="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')-compute@developer.gserviceaccount.com"; fi
HOOK_URL=$(jq -r '.spec.template.spec.containers[0].env[]? | select(.name=="LEAD_WEBHOOK_URL") | .value' /tmp/tc.json)
HOOK_SECRET=$(jq -r '.spec.template.spec.containers[0].env[]? | select(.name=="LEAD_WEBHOOK_SECRET") | .value' /tmp/tc.json)
rm -f /tmp/tc.json
[ -n "$HOOK_URL" ] || { echo "tracking-check no tiene LEAD_WEBHOOK_URL"; exit 1; }

for s in dataforseo-login dataforseo-password; do
  gcloud secrets describe "$s" >/dev/null || { echo "Falta el secreto $s en Secret Manager"; exit 1; }
  gcloud secrets add-iam-policy-binding "$s" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor --quiet >/dev/null
done

cd "$(dirname "$0")"
gcloud run deploy competencia-check --source . --region "$REGION" --quiet \
  --allow-unauthenticated --memory 512Mi --cpu 1 --concurrency 10 --timeout 180 --max-instances 1 \
  --service-account "$SA" \
  --set-secrets "DFS_LOGIN=dataforseo-login:latest,DFS_PASSWORD=dataforseo-password:latest" \
  --set-env-vars "^|^LEAD_WEBHOOK_URL=$HOOK_URL|LEAD_WEBHOOK_SECRET=$HOOK_SECRET|ALLOWED_ORIGINS=https://richadsdigitalmarketing.com,https://www.richadsdigitalmarketing.com|REPORTS_PER_DAY=10|REPORTS_PER_IP=2|REPORTS_PER_EMAIL=2|KEYWORDS=30|USD_EUR=0.88" \
  >/tmp/competencia-deploy.log 2>&1 || { tail -30 /tmp/competencia-deploy.log; exit 1; }
echo "DESPLEGADO: $(gcloud run services describe competencia-check --region "$REGION" --format='value(status.url)')"
