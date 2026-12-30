ALTER TABLE refunds ADD COLUMN idempotency_key VARCHAR(100) NULL;
CREATE UNIQUE INDEX uk_refund_payment_idempotency ON refunds(payment_id,idempotency_key);
