# Database Migration Instructions

## ⚠️ **IMPORTANT: Run Migration**

The error `column auditLog.module does not exist` indicates that the database migration has not been run yet.

### **Step 1: Run the Migration**

```bash
npm run db:migrate
```

This will:
- Create new enum types (`audit_module_enum`, `audit_action_enum`, `actor_type_enum`)
- Add all new columns to `audit_logs` table:
  - `module` (enum)
  - `actor_type` (enum)
  - `actor_name` (varchar)
  - `actor_email` (varchar)
  - `action` (enum - replaces old varchar)
  - `action_description` (text)
  - `entity_name` (varchar)
  - `changes` (jsonb)
  - `ip_address` (varchar)
  - `user_agent` (text)
  - `request_id` (varchar)
  - `session_id` (varchar)
  - `success` (boolean)
  - `error_message` (text)
- Migrate existing data from old format to new format
- Create new indexes for performance

### **Step 2: Verify Migration**

After running the migration, verify it worked:

```sql
-- Check if new columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'audit_logs' 
ORDER BY column_name;
```

You should see:
- `module` (enum)
- `actor_type` (enum)
- `action` (enum)
- `created_at` (timestamptz)
- And all other new columns

### **Step 3: Test API**

After migration, test the audit logs endpoint:

```bash
curl http://localhost:9002/api/admin/audit-logs
```

---

## 🔧 **Migration Details**

### **What the Migration Does:**

1. **Creates Enum Types:**
   - `audit_module_enum`: listings, users, agencies, etc.
   - `audit_action_enum`: created, updated, deleted, approved, etc.
   - `actor_type_enum`: admin, customer, system, api

2. **Handles Existing Data:**
   - Renames old `action` (varchar) to `action_old`
   - Adds new `action` (enum)
   - Migrates old action strings to new enum values
   - Drops `action_old` after migration

3. **Adds New Columns:**
   - All columns are nullable initially (except defaults)
   - Existing rows get default values

4. **Creates Indexes:**
   - `idx_audit_logs_module_created_at`
   - `idx_audit_logs_actor_type_actor_id_created_at`
   - `idx_audit_logs_action_created_at`
   - `idx_audit_logs_ip_address`

---

## ⚠️ **If Migration Fails**

If you encounter errors:

1. **Check Database Connection:**
   ```bash
   # Verify database is running
   psql -h localhost -p 5433 -U apartments -d apartments_db
   ```

2. **Check Existing Columns:**
   ```sql
   \d audit_logs
   ```

3. **Manual Migration (if needed):**
   - The migration file is at: `packages/database/src/migrations/1768000000000-EnhanceAuditLogsTable.ts`
   - You can run it manually or fix any issues

4. **Rollback (if needed):**
   ```bash
   npm run db:migrate:revert
   ```

---

## ✅ **After Migration**

Once the migration is complete:
- The API endpoint `/api/admin/audit-logs` will work
- New audit logs will use the enhanced format
- Old audit logs will be migrated to the new format

