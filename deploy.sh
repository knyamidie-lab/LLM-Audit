#!/bin/bash
set -euo pipefail

# ─── Configuration ────────────────────────────────────────────────────────────
PROJECT_ID="${GCP_PROJECT_ID:-gen-lang-client-0422483476}"
SERVICE_NAME="${SERVICE_NAME:-llm-audit-engine}"
REGION="${REGION:-us-central1}"
IMAGE="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"

if [ -z "$PROJECT_ID" ]; then
  echo "Error: GCP_PROJECT_ID is not set and no default project configured."
  echo "Run: gcloud config set project YOUR_PROJECT_ID"
  exit 1
fi

echo "Deploying to Cloud Run"
echo "  Project:  $PROJECT_ID"
echo "  Service:  $SERVICE_NAME"
echo "  Region:   $REGION"
echo "  Image:    $IMAGE"
echo ""

# ─── Build & push image ───────────────────────────────────────────────────────
echo "Building and pushing Docker image..."
gcloud builds submit \
  --tag "$IMAGE" \
  --project="$PROJECT_ID" \
  .

# ─── Deploy to Cloud Run ──────────────────────────────────────────────────────
echo "Deploying to Cloud Run..."
gcloud run deploy "$SERVICE_NAME" \
  --image "$IMAGE" \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10 \
  --project="$PROJECT_ID"

# ─── Print service URL ────────────────────────────────────────────────────────
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" \
  --region "$REGION" \
  --project="$PROJECT_ID" \
  --format "value(status.url)")

echo ""
echo "======================================================"
echo "  Deployment complete!"
echo "  Service URL: $SERVICE_URL"
echo "======================================================"
echo ""
echo "NEXT STEP: Set your GEMINI_API_KEY in Cloud Console:"
echo "  1. Go to Cloud Run > $SERVICE_NAME > Edit & Deploy New Revision"
echo "  2. Variables & Secrets > Add Variable"
echo "     Name:  GEMINI_API_KEY"
echo "     Value: <your key>"
echo "  3. Click Deploy"
echo ""
echo "The app will be fully functional once the key is set."
