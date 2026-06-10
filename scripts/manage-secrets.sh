#!/bin/bash

# manage-secrets.sh
# Usage: ./scripts/manage-secrets.sh [local|staging|production]

ENV=$1
if [ -z "$ENV" ]; then
  ENV="local"
fi

ENV_FILE=".env.$ENV"
if [ ! -f "$ENV_FILE" ]; then
  if [ -f ".env" ]; then
    ENV_FILE=".env"
  else
    echo "Error: $ENV_FILE or .env not found."
    exit 1
  fi
fi

echo "Setting secrets from $ENV_FILE for environment: $ENV"

if command -v supabase &> /dev/null; then
  echo "Supabase CLI found, running: supabase secrets set --env-file $ENV_FILE"
  supabase secrets set --env-file "$ENV_FILE" 2>&1
  echo "Supabase CLI secrets sync complete."
else
  echo "Supabase CLI not found. Secrets must be set manually in Supabase Dashboard."
  echo "Go to: https://supabase.com/dashboard/project/zwcoqkkzudewuhzhsfkc/settings/api"
fi

echo "Secrets update complete."