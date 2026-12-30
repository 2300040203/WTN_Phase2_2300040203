CREATE TABLE user_profiles (
    id BINARY(16) NOT NULL,
    auth_user_id BINARY(16) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone_number VARCHAR(30),
    date_of_birth DATE,
    gender VARCHAR(30),
    profile_image_url VARCHAR(2048),
    address_line VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100),
    postal_code VARCHAR(20),
    profile_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_user_profiles_auth_user_id UNIQUE (auth_user_id),
    CONSTRAINT chk_user_profiles_status CHECK (profile_status IN ('ACTIVE','INACTIVE'))
) ENGINE=InnoDB;
CREATE INDEX idx_user_profiles_email ON user_profiles(email);
CREATE INDEX idx_user_profiles_name ON user_profiles(last_name, first_name);
CREATE INDEX idx_user_profiles_city_status ON user_profiles(city, profile_status);
