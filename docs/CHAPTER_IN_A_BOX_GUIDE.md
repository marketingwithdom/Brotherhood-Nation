# Brotherhood Nation: Chapter-in-a-Box Orchestration Guide

This guide describes how to provision, configure, and manage local chapters within the Brotherhood Nation ecosystem.

## Architecture Overview

The platform uses a **multi-tenant architecture** within a single Supabase instance. Separation is maintained via:
- `organizations` (Affiliates/Licensees)
- `chapters` (Local groups)
- Row Level Security (RLS) policies using `org_id` and `chapter_id`.

## Provisioning a New Chapter

### 1. Licensee Onboarding
A new licensee applies via the Affiliate Portal. Upon approval:
- An entry is created in `organizations`.
- The user is assigned the `affiliate` role for that organization in `user_roles`.

### 2. Chapter Creation
The Affiliate creates a chapter through their dashboard:
- A new entry is created in `chapters` linked to their `org_id`.
- The Affiliate is automatically assigned as a `chapter_leader` (if they are the first one) or they can appoint one.

### 3. Technical Setup Checklist
- [ ] Ensure `org_id` and `chapter_id` are correctly set.
- [ ] Verify RLS policies are active for the new chapter's data.
- [ ] Configure Stripe products/prices for the chapter's specific dues if they differ from global defaults.

## Deployment Automation

### Edge Functions
Deploy all functions using the provided script:
```bash
./scripts/deploy-functions.sh production
```

### Database Migrations
Apply migrations using Supabase CLI:
```bash
supabase db push
```

## Secret Management
Maintain a `.env.production` file for production secrets. Use the management script to sync them:
```bash
./scripts/manage-secrets.sh production
```

## Backup and Recovery
- **Global:** Handled by Supabase automated backups.
- **Per-Chapter:** Use `scripts/backup-chapter.sh` for targeted data exports if a licensee requests their data.

## Scaling Considerations
- As the number of chapters grows, monitor RLS performance.
- Use `00008_rls_performance_tuning.sql` as a baseline for optimization.
- Consider moving to a dedicated Supabase instance per Large-Scale Organization (Franchise) if data isolation requirements increase.
