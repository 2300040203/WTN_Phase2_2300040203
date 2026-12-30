# GenAI Actual Output and Verification

## Session basis

The evidence in this file was generated in the current Copilot coding-agent session. It is not presented as a third-party external AI transcript.

## Exercise 1: Generate REST test cases

### Prompt

"Generate positive and negative test cases for Spring Student, Course and Marks CRUD APIs, including validation and role authorization."

### Actual generated test outline

1. Admin can create/read/update/delete a student.
2. Faculty can list students but cannot create/update/delete them.
3. Student cannot access management student writes.
4. Student name must not be empty.
5. Email must be valid.
6. Marks must be from 0 to 100.
7. Course code must be unique.
8. Course score must not exceed maxScore.
9. Marks create/update requires Admin or Faculty.
10. Unauthorized requests must return 401.
11. Forbidden role requests must return 403.
12. Gateway Student/Course/Marks routes must preserve JWT authorization.

### Technical verification

This outline is covered by the Spring MockMvc tests and the live `FINAL_ROLE_AND_CRUD_EVIDENCE.json` report. Student, Course and Marks temporary data was created and cleaned.

## Exercise 2: Explain exceptions

### Prompt

"Explain the purpose and handling of StudentNotFoundException, DuplicateStudentException and InvalidMarksException."

### Actual generated explanation

- `StudentNotFoundException` maps a missing student ID to a 404 response.
- `DuplicateStudentException` maps duplicate email/roll-number identity to a conflict response.
- `InvalidMarksException` rejects values outside 0-100 before persistence.
- Global `@RestControllerAdvice` translates domain and validation failures into Problem Details or explicit 400/404/409 responses.

### Technical verification

`StudentControllerIntegrationTest` verifies invalid fields, duplicate email and not-found behavior.

## Exercise 3: Generate and verify SQL

### Prompt

"Generate SQL to verify one-to-one, one-to-many and many-to-many relationships."

### Actual generated SQL

```sql
SELECT 'ADDRESS_JOIN', COUNT(*) FROM student s
JOIN address a ON a.id = s.address_id;

SELECT 'DEPARTMENT_JOIN', COUNT(*) FROM student s
JOIN department d ON d.id = s.department_id;

SELECT 'COURSE_JOIN', COUNT(*) FROM student_course sc
JOIN student s ON s.id = sc.student_id
JOIN course c ON c.id = sc.course_id;
```

### Actual verification output

- ADDRESS_JOIN: 0
- DEPARTMENT_JOIN: 5
- COURSE_JOIN: 0

The join statements executed successfully. Zero address/course rows reflect current database state, not missing relationship mappings; source mappings are visible in `Student`, `Address`, `Department`, and `Course`.

## Exercise 4: Review Spring code

### Prompt

"Review StudentService, CourseService and MarkService for bugs, security issues and improvements."

### Actual generated review

No critical authorization bypass was found in the reviewed controllers:
- Method-level `@PreAuthorize` protects Student, Course and Marks writes.
- JWT claims map to role authorities.
- Marks, Student and Course services validate required fields.
- Student Kafka publication uses synchronous acknowledgement.

Improvement areas:
1. Move from browser `sessionStorage` JWTs to an HTTP-only secure cookie for stronger XSS resistance.
2. Add refresh tokens and token revocation.
3. Add explicit rate limiting to authentication and write endpoints.
4. Add dead-letter handling and idempotency keys for Kafka consumer failures.
5. Replace `ddl-auto=update` with reviewed migration-only behavior for Course and Marks database startup.

### Technical verification

These improvements are source-backed findings. Existing role tests and live unauthorized checks passed. The findings do not claim that improvements which were not implemented are complete.
