ALTER TABLE payments ADD COLUMN successful_booking_key BINARY(16) GENERATED ALWAYS AS (CASE WHEN payment_status IN ('SUCCEEDED','REFUND_PENDING','PARTIALLY_REFUNDED','REFUNDED') THEN booking_id ELSE NULL END) STORED;
CREATE UNIQUE INDEX uk_payment_successful_booking ON payments(successful_booking_key);
