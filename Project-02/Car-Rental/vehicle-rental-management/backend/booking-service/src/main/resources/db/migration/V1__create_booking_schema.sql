CREATE TABLE bookings (
 id BINARY(16) NOT NULL, booking_reference VARCHAR(40) NOT NULL, customer_id BINARY(16) NOT NULL,
 vehicle_id BINARY(16) NOT NULL, start_date DATE NOT NULL, end_date DATE NOT NULL,
 pickup_location VARCHAR(255) NOT NULL, return_location VARCHAR(255) NOT NULL,
 daily_rate DECIMAL(12,2) NOT NULL, rental_days INT NOT NULL,
 base_rental_amount DECIMAL(12,2) NOT NULL, security_deposit DECIMAL(12,2) NOT NULL,
 total_amount DECIMAL(12,2) NOT NULL, currency_code VARCHAR(3) NOT NULL,
 booking_status VARCHAR(20) NOT NULL DEFAULT 'PENDING', cancellation_reason VARCHAR(500),
 rental_time_zone VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
 actual_pickup_at TIMESTAMP(6), actual_return_at TIMESTAMP(6),
 created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
 PRIMARY KEY(id), CONSTRAINT uk_bookings_reference UNIQUE(booking_reference),
 CONSTRAINT chk_booking_status CHECK(booking_status IN ('PENDING','CONFIRMED','CANCELLED','REJECTED','PICKED_UP','COMPLETED'))
) ENGINE=InnoDB;
CREATE INDEX idx_bookings_customer ON bookings(customer_id);
CREATE INDEX idx_bookings_vehicle_dates ON bookings(vehicle_id,start_date,end_date);
CREATE INDEX idx_bookings_status ON bookings(booking_status);
CREATE TABLE booking_status_history (
 id BINARY(16) NOT NULL, booking_id BINARY(16) NOT NULL, previous_status VARCHAR(20),
 new_status VARCHAR(20) NOT NULL, reason VARCHAR(500) NOT NULL, changed_by BINARY(16),
 change_source VARCHAR(20) NOT NULL, changed_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 PRIMARY KEY(id), CONSTRAINT fk_booking_history_booking FOREIGN KEY(booking_id) REFERENCES bookings(id),
 CONSTRAINT chk_history_source CHECK(change_source IN ('USER','SYSTEM'))
) ENGINE=InnoDB;
CREATE TABLE vehicle_booking_locks (
 vehicle_id BINARY(16) NOT NULL, PRIMARY KEY(vehicle_id)
) ENGINE=InnoDB;
CREATE TABLE booking_outbox (
 id BINARY(16) NOT NULL, operation_id VARCHAR(64) NOT NULL, booking_id BINARY(16) NOT NULL,
 vehicle_id BINARY(16) NOT NULL, operation_type VARCHAR(20) NOT NULL,
 sequence_number BIGINT NOT NULL, payload TEXT NOT NULL, payload_hash VARCHAR(64) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'PENDING', attempt_count INT NOT NULL DEFAULT 0,
 next_retry_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 processed_at TIMESTAMP(6), last_error VARCHAR(2000), changed_by BINARY(16),
 reason VARCHAR(500), result_status VARCHAR(30), result_payload TEXT,
 previous_vehicle_status VARCHAR(20), new_vehicle_status VARCHAR(20),
 result_error VARCHAR(2000), claimed_at TIMESTAMP(6), claimed_by VARCHAR(100),
 retry_by BINARY(16), retry_at TIMESTAMP(6),
 PRIMARY KEY(id), CONSTRAINT uk_outbox_operation UNIQUE(operation_id),
 CONSTRAINT uk_outbox_sequence UNIQUE(booking_id,sequence_number)
) ENGINE=InnoDB;
