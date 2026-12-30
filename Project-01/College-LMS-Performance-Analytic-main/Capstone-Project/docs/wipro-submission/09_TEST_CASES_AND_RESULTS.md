# 9. Test Cases and Results

| Check | Result |
|---|---|
| Static Node tests | 13 passed, 0 failed |
| Spring Maven tests | 12 passed, 0 failed |
| Marks Kafka consumer tests | 2 passed after invalid-event test |
| Course integration test | 1 passed |
| Fastify production build | Passed |
| Next production build | Passed |
| Live Fastify health | 200 |
| Live Next frontend | 200 |
| Live ADMIN login/dashboard | Passed |
| Unauthorized dashboard | 401 |
| Kafka broker/topic | Healthy; topic offset 2 consumed |
| Resilience4J live cycle | CLOSED, OPEN, HALF_OPEN, CLOSED |
| Browser admin workflow | Login, dashboard, student create/edit/delete, logout verified |
| Browser faculty workflow | Login, dashboard, course create, roster view verified |
| Browser student workflow | Login and dashboard verified |
| Unauthorized browser route | Direct management URL rejected with sign-in-required state |
| Marks live CRUD | Create, view, update, delete and cleanup verified |
| Responsive viewport | 1440px, 768px, and 390px verified without horizontal overflow |
| Next repeated health | 5 consecutive HTTP 200 responses verified |

