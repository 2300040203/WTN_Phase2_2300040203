CREATE TABLE department (
    id BINARY(16) NOT NULL,
    name VARCHAR(120) NOT NULL,
    CONSTRAINT pk_department PRIMARY KEY (id),
    CONSTRAINT uq_department_name UNIQUE (name)
);

CREATE TABLE address (
    id BINARY(16) NOT NULL,
    address_line1 VARCHAR(160) NOT NULL,
    address_line2 VARCHAR(160),
    city VARCHAR(100) NOT NULL,
    region VARCHAR(100),
    postal_code VARCHAR(24),
    country VARCHAR(100) NOT NULL,
    CONSTRAINT pk_address PRIMARY KEY (id)
);

CREATE TABLE student (
    id BINARY(16) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    marks DECIMAL(5, 2),
    semester INTEGER,
    department_id BINARY(16),
    address_id BINARY(16),
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    CONSTRAINT pk_student PRIMARY KEY (id),
    CONSTRAINT uq_student_email UNIQUE (email),
    CONSTRAINT uq_student_address UNIQUE (address_id),
    CONSTRAINT fk_student_department FOREIGN KEY (department_id) REFERENCES department (id),
    CONSTRAINT fk_student_address FOREIGN KEY (address_id) REFERENCES address (id),
    CONSTRAINT ck_student_marks CHECK (marks IS NULL OR (marks >= 0 AND marks <= 100)),
    CONSTRAINT ck_student_semester CHECK (semester IS NULL OR (semester >= 1 AND semester <= 12))
);

CREATE INDEX idx_student_name ON student (last_name, first_name);
CREATE INDEX idx_student_department ON student (department_id);
