# Browser End-to-End Verification

## Authentication and roles

- Admin login and dashboard verified.
- Faculty login and dashboard verified.
- Student login and dashboard verified.
- Logout returned to the login portal.
- Direct unauthenticated access to `/manage/students` displayed a sign-in-required state.

## Student workflow

- Created a temporary browser-test student.
- Verified the record in the live student table.
- Edited the student name.
- Viewed the updated record.
- Deleted the temporary student and confirmed the table returned to one live record.

## Course workflow

- Faculty created a temporary browser-test course.
- Verified the course in the live course catalogue.
- Opened the faculty course roster; the roster was correctly read-only for faculty.
- Administrator-level deletion was available and the temporary course was removed through the live LMS API.

## Marks workflow

- Marks CRUD was verified through the live Spring marks API:
  - Create: passed
  - View: passed
  - Update: passed
  - Delete and cleanup: passed
- The Next.js application does not currently expose a dedicated marks-management page; this is not claimed as browser-UI coverage.

## Responsive verification

| Viewport | Result |
|---|---|
| 1440 x 900 | No horizontal overflow |
| 768 x 1024 | No horizontal overflow |
| 390 x 844 | No horizontal overflow |

## Runtime reliability

The Next.js dev process initially served stale production `.next` bundles and logged React Client Manifest errors. Only `apps/web/.next` was cleared and the dev server restarted. Five repeated HTTP checks then returned 200, and the browser console no longer showed the previous 404/manifest failures.
