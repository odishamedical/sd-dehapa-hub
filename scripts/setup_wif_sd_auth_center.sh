#!/usr/bin/env bash
# Stage H2-B1B-2G: Keyless Vercel OIDC -> Google Cloud Workload Identity Federation Setup
# Run in Google Cloud Shell on project sd-auth-center.
# Creates ZERO permanent service-account private keys.

set -euo pipefail

PROJECT_ID="sd-auth-center"
PROJECT_NUMBER="393346058191"
VERCEL_TEAM_SLUG="odishamedical-8478s-projects"
VERCEL_PROJECT_ID="prj_FJrumyytjHpLtj6sjzNlgOq0irbZ"

SA_NAME="dehapa-vercel-runtime"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
POOL_ID="vercel-pool"
PROVIDER_ID="vercel-oidc"

gcloud config set project "$PROJECT_ID"

# 1. Create dedicated least-privilege runtime service account
gcloud iam service-accounts create "$SA_NAME" \
  --project="$PROJECT_ID" \
  --display-name="DEHAPA Vercel Keyless Runtime" || true

# Grant ONLY Firestore document access and read-only Auth lookup (NO Owner, NO Editor, NO Auth Admin)
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${SA_EMAIL}" \
  --role="roles/datastore.user"

gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${SA_EMAIL}" \
  --role="roles/firebaseauth.viewer"

# 2. Create Workload Identity Pool & OIDC Provider restricted to sd-dehapa-hub production
gcloud iam workload-identity-pools create "$POOL_ID" \
  --project="$PROJECT_ID" \
  --location="global" \
  --display-name="Vercel OIDC Pool" || true

gcloud iam workload-identity-pools providers create-oidc "$PROVIDER_ID" \
  --project="$PROJECT_ID" \
  --location="global" \
  --workload-identity-pool="$POOL_ID" \
  --display-name="Vercel OIDC Provider" \
  --issuer-uri="https://oidc.vercel.com/${VERCEL_TEAM_SLUG}" \
  --allowed-audiences="https://vercel.com/${VERCEL_TEAM_SLUG}" \
  --attribute-mapping="google.subject=assertion.sub,attribute.environment=assertion.environment,attribute.project_id=assertion.project_id,attribute.project_env=assertion.project_id+'_'+assertion.environment" \
  --attribute-condition="assertion.project_id == '${VERCEL_PROJECT_ID}' && assertion.environment == 'production'"

# 3. Allow ONLY sd-dehapa-hub (prj_FJrumyytjHpLtj6sjzNlgOq0irbZ) production environment to impersonate
gcloud iam service-accounts add-iam-policy-binding "$SA_EMAIL" \
  --project="$PROJECT_ID" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/attribute.project_env/${VERCEL_PROJECT_ID}_production"

echo "VERIFIED WIF SETUP:"
echo "GCP_WIF_PROVIDER=//iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/providers/${PROVIDER_ID}"
echo "GCP_RUNTIME_SA_EMAIL=${SA_EMAIL}"
