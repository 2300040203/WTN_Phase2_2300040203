CREATE TABLE course (
    id BINARY(16) NOT NULL,
    course_code VARCHAR(32) NOT NULL,
    course_name VARCHAR(160) NOT NULL,
    description VARCHAR(2000),
    credits INTEGER NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    CONSTRAINT pk_course PRIMARY KEY (id),
    CONSTRAINT uq_course_code UNIQUE (course_code),
    CONSTRAINT ck_course_credits CHECK (credits BETWEEN 1 AND 30)
);

CREATE TABLE student_course (
    student_id BINARY(16) NOT NULL,
    course_id BINARY(16) NOT NULL,
    CONSTRAINT pk_student_course PRIMARY KEY (student_id, course_id),
    CONSTRAINT fk_student_course_student FOREIGN KEY (student_id) REFERENCES student (id) ON DELETE CASCADE,
    CONSTRAINT fk_student_course_course FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE
);

CREATE INDEX idx_student_course_course ON student_course (course_id);
