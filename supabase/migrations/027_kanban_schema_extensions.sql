-- ============================================
-- 027_KANBAN_SCHEMA_EXTENSIONS.SQL
-- Enhancing tasks table for Kanban functionality
-- ============================================

-- 1. Add order column for persistent drag-and-drop sequencing
ALTER TABLE tasks 
ADD COLUMN IF NOT EXISTS "order" INTEGER DEFAULT 0;

-- 2. Ensure status matches standard Kanban columns if not already
-- Current statuses are likely 'pending', 'in_progress', 'completed'
-- We'll normalize them if needed, but for now we'll just add the order.

-- 3. Create index for sorting and performance
CREATE INDEX IF NOT EXISTS idx_tasks_status_order ON tasks(status, "order");

-- 4. Set initial order for existing tasks
WITH ordered_tasks AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY company_id, status ORDER BY created_at) as row_num
  FROM tasks
)
UPDATE tasks
SET "order" = ordered_tasks.row_num
FROM ordered_tasks
WHERE tasks.id = ordered_tasks.id;
