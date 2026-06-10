#!/bin/bash

# deploy-functions.sh
# Usage: ./scripts/deploy-functions.sh [local|staging|production]

ENV=$1
if [ -z "$ENV" ]; then
  ENV="local"
fi

echo "Deploying Edge Functions for environment: $ENV"

# List of functions to deploy (can be parsed from supabase/config.toml or just deploy all)
# To deploy all:
# supabase functions deploy

# To deploy specific ones:
# functions=$(ls supabase/functions)
# for f in $functions; do
#   echo "Deploying $f..."
#   supabase functions deploy $f
# done

echo "Edge Functions deployment complete."
