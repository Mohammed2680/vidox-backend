#!/usr/bin/env bash
set -euo pipefail

: "${GCP_PROJECT_ID:?Set GCP_PROJECT_ID}"
: "${GCP_REGION:=me-central1}"
: "${SERVICE_NAME:=vidox-recommendations}"
: "${SECRET_NAME:=vidox-youtube-api-key}"

# The secret value is never placed in the image or Android build.
gcloud config set project "$GCP_PROJECT_ID" >/dev/null
gcloud services enable run.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com

if ! gcloud secrets describe "$SECRET_NAME" >/dev/null 2>&1; then
  echo "Create the secret first without putting it in source control:"
  echo "  printf '%s' \"\$YOUTUBE_API_KEY\" | gcloud secrets create $SECRET_NAME --data-file=-"
  exit 2
fi

gcloud run deploy "$SERVICE_NAME" \
  --source . \
  --region "$GCP_REGION" \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars "NODE_ENV=production" \
  --set-secrets "YOUTUBE_API_KEY=${SECRET_NAME}:latest" \
  --timeout 30s \
  --max 3

gcloud run services describe "$SERVICE_NAME" --region "$GCP_REGION" --format='value(status.url)'
