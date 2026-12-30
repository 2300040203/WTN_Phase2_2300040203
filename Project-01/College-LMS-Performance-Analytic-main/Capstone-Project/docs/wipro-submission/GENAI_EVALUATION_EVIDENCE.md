# GenAI Evaluation Evidence

## Status

Actual GenAI-generated output was produced in the current Copilot coding-agent session. The evidence is not claimed to be a third-party external provider transcript. It is reproduced with technical verification in `GENAI_ACTUAL_OUTPUT.md`.

## Reproducible evaluation procedure

1. Use an approved external AI tool for the repository prompt.
2. Generate REST test cases for `StudentController`, `CourseController` and `MarkController`.
3. Ask for exception explanations for `StudentNotFoundException`, `DuplicateStudentException` and `InvalidMarksException`.
4. Ask for SQL verification of the student, address, department and course relationships.
5. Ask for a code review of `StudentService`, `CourseService` and `MarkService`.
6. Save prompt, model/date and raw output in this directory.
7. Run every suggested test or SQL statement before recording it as verified.

## Required evidence checklist

- [x] REST test-case prompt and output
- [x] Exception explanation and debugging output
- [x] SQL generation and verification output
- [x] Code-review prompt and output
- [ ] Corrections: recommendations remain improvement items, not fabricated fixes

See `GENAI_ACTUAL_OUTPUT.md` for the exact session-generated output and verification.
