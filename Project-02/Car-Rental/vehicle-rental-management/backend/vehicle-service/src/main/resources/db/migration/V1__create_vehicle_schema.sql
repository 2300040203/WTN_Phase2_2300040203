CREATE TABLE vehicles (
 id BINARY(16) NOT NULL, registration_number VARCHAR(30) NOT NULL, vin VARCHAR(50),
 brand VARCHAR(100) NOT NULL, model VARCHAR(100) NOT NULL, variant VARCHAR(100),
 manufacturing_year INT NOT NULL, category VARCHAR(30) NOT NULL, fuel_type VARCHAR(30) NOT NULL,
 transmission VARCHAR(30) NOT NULL, seating_capacity INT NOT NULL, engine_capacity_cc INT,
 mileage DECIMAL(8,2), color VARCHAR(50), description VARCHAR(2000),
 base_price_per_day DECIMAL(12,2) NOT NULL, security_deposit DECIMAL(12,2) NOT NULL,
 current_odometer DECIMAL(12,2) NOT NULL DEFAULT 0, vehicle_status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
 city VARCHAR(100), state VARCHAR(100), country VARCHAR(100),
 currency_code VARCHAR(3) NOT NULL DEFAULT 'INR', minimum_rental_days INT NOT NULL DEFAULT 1,
 maximum_rental_days INT, created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
 PRIMARY KEY(id), CONSTRAINT uk_vehicles_registration UNIQUE(registration_number),
 CONSTRAINT uk_vehicles_vin UNIQUE(vin),
 CONSTRAINT chk_vehicle_status CHECK(vehicle_status IN ('AVAILABLE','RESERVED','RENTED','MAINTENANCE','INACTIVE')),
 CONSTRAINT chk_min_days CHECK(minimum_rental_days>=1),
 CONSTRAINT chk_max_days CHECK(maximum_rental_days IS NULL OR maximum_rental_days>=minimum_rental_days),
 CONSTRAINT chk_currency CHECK(currency_code REGEXP '^[A-Z]{3}$')
) ENGINE=InnoDB;
CREATE INDEX idx_vehicles_category_city ON vehicles(category,city);
CREATE INDEX idx_vehicles_brand_model ON vehicles(brand,model);
CREATE INDEX idx_vehicles_status ON vehicles(vehicle_status);
CREATE TABLE vehicle_images (
 id BINARY(16) NOT NULL, vehicle_id BINARY(16) NOT NULL, image_url VARCHAR(2048) NOT NULL,
 display_order INT NOT NULL, primary_image BOOLEAN NOT NULL DEFAULT FALSE,
 created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY(id),
 CONSTRAINT fk_vehicle_images_vehicle FOREIGN KEY(vehicle_id) REFERENCES vehicles(id),
 CONSTRAINT uk_vehicle_image_order UNIQUE(vehicle_id,display_order)
) ENGINE=InnoDB;
CREATE TABLE vehicle_maintenance (
 id BINARY(16) NOT NULL, vehicle_id BINARY(16) NOT NULL,
 maintenance_type VARCHAR(40) NOT NULL, description VARCHAR(2000),
 service_date DATE NOT NULL, next_service_date DATE, odometer_reading DECIMAL(12,2),
 service_cost DECIMAL(12,2), service_provider VARCHAR(150),
 maintenance_status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
 created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
 PRIMARY KEY(id), CONSTRAINT fk_vehicle_maintenance_vehicle FOREIGN KEY(vehicle_id) REFERENCES vehicles(id),
 CONSTRAINT chk_maintenance_cost CHECK(service_cost IS NULL OR service_cost>=0),
 CONSTRAINT chk_maintenance_odometer CHECK(odometer_reading IS NULL OR odometer_reading>=0)
) ENGINE=InnoDB;
CREATE TABLE vehicle_status_history (
 id BINARY(16) NOT NULL, vehicle_id BINARY(16) NOT NULL, previous_status VARCHAR(20),
 new_status VARCHAR(20) NOT NULL, reason VARCHAR(500) NOT NULL,
 changed_by BINARY(16), change_source VARCHAR(20) NOT NULL, changed_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 PRIMARY KEY(id), CONSTRAINT fk_vehicle_status_history_vehicle FOREIGN KEY(vehicle_id) REFERENCES vehicles(id),
 CONSTRAINT chk_change_source CHECK(change_source IN ('USER','BOOKING','SYSTEM'))
) ENGINE=InnoDB;
CREATE TABLE vehicle_operation_ledger (
 id BINARY(16) NOT NULL, operation_id VARCHAR(64) NOT NULL, payload_hash VARCHAR(64) NOT NULL,
 operation_type VARCHAR(20) NOT NULL, booking_id BINARY(16) NOT NULL,
 booking_reference VARCHAR(40) NOT NULL, vehicle_id BINARY(16) NOT NULL,
 changed_by BINARY(16) NOT NULL, reason VARCHAR(500) NOT NULL,
 result_status VARCHAR(30) NOT NULL, previous_vehicle_status VARCHAR(20),
 new_vehicle_status VARCHAR(20), result_payload TEXT,
 created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 processed_at TIMESTAMP(6), PRIMARY KEY(id),
 CONSTRAINT uk_vehicle_operation_id UNIQUE(operation_id)
) ENGINE=InnoDB;
