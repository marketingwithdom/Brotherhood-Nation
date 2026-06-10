#!/bin/bash
# seed-test-users.sh - E2E Test User Seeder
# Creates test accounts using Supabase Admin API (bypasses email rate limits)
# Requires: SUPABASE_SERVICE_ROLE_KEY in .env
# Usage: bash seed-test-users.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ -f .env ]; then
  SERVICE_ROLE_KEY=$(grep -E "^SUPABASE_SERVICE_ROLE_KEY=" .env | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//')
else
  echo "Error: .env not found. Copy from .env.example and set SERVICE_ROLE_KEY"
  exit 1
fi

SUPABASE_URL="https://zwcoqkkzudewuhzhsfkc.supabase.co"

declare -A USERS
USERS["test-admin@brotherhoodnation.com"]="Admin123!:platform_admin:Admin User"
USERS["test-affiliate@brotherhoodnation.com"]="Affiliate123!:affiliate:Affiliate User"
USERS["test-leader@brotherhoodnation.com"]="Leader123!:chapter_leader:Chapter Leader"
USERS["test-member@brotherhoodnation.com"]="Member123!:member:Member User"

for email in "${!USERS[@]}"; do
  IFS=':' read -r password role name <<< "${USERS[$email]}"
  echo "Creating $email ($role)..."
  
  RESPONSE=$(curl -s -X POST "$SUPABASE_URL/auth/v1/admin/users" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$email\",\"password\":\"$password\",\"email_confirm\":true}")
  
  USER_ID=$(echo "$RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('id',''))" 2>/dev/null || echo "")
  
  if [ -n "$USER_ID" ]; then
    curl -s -X POST "$SUPABASE_URL/rest/v1/profiles" \
      -H "apikey: $SERVICE_ROLE_KEY" \
      -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
      -H "Content-Type: application/json" \
      -d "{\"id\":\"$USER_ID\",\"full_name\":\"$name\"}" > /dev/null
    
    curl -s -X POST "$SUPABASE_URL/rest/v1/user_roles" \
      -H "apikey: $SERVICE_ROLE_KEY" \
      -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
      -H "Content-Type: application/json" \
      -d "{\"user_id\":\"$USER_ID\",\"role\":\"$role\"}" > /dev/null
    
    echo "  OK: $USER_ID"
  else
    echo "  SKIP: $(echo "$RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('msg','exists'))" 2>/dev/null)"
  fi
done

echo ""
echo "=== Test Credentials ==="
echo "Admin:    test-admin@brotherhoodnation.com / Admin123!"
echo "Affiliate: test-affiliate@brotherhoodnation.com / Affiliate123!"
echo "Leader:   test-leader@brotherhoodnation.com / Leader123!"
echo "Member:   test-member@brotherhoodnation.com / Member123!"