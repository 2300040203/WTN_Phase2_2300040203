CREATE DATABASE IF NOT EXISTS studentdb
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

GRANT ALL PRIVILEGES ON studentdb.* TO 'wipro_app'@'%';

CREATE DATABASE IF NOT EXISTS course_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

CREATE DATABASE IF NOT EXISTS marks_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

GRANT ALL PRIVILEGES ON course_db.* TO 'wipro_app'@'%';
GRANT ALL PRIVILEGES ON marks_db.* TO 'wipro_app'@'%';
FLUSH PRIVILEGES;
