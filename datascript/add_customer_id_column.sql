-- Migration: Add customer_id column to order table
-- This migration adds the customer_id foreign key to the order table
-- to track which customer placed each kiosk order

ALTER TABLE "order"
ADD COLUMN IF NOT EXISTS customer_id BIGINT REFERENCES app_user2(user_id);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_order_customer_id ON "order"(customer_id);

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Migration completed: customer_id column added to order table';
END $$;
