# Resilience4J Verification

## Configuration

`studentService` uses a 5-call sliding window, 3 minimum calls, 50% failure threshold, 10-second open duration, and 2 permitted half-open calls.

## Live test sequence

1. Student-service was healthy and a real student/course enrollment succeeded.
2. The actuator reported `CLOSED` with 1 successful call and 0 failures.
3. Student-service was stopped.
4. Five enrollment calls were made. The calls returned fallback HTTP 500 responses.
5. The actuator reported `OPEN`, 66.7% failure rate, and 3 downstream calls not permitted.
6. Student-service was restarted and Eureka registration recovered.
7. The actuator observed `HALF_OPEN` during the permitted recovery window.
8. Two successful downstream enrollment calls were made.
9. The actuator returned `CLOSED` with 0 failed calls.

## Root-cause fix verified

OpenFeign did not initially propagate JWT authorization. The course-service now copies the incoming bearer token to downstream student-service calls. The subsequent real enrollment succeeded and the breaker recovered to CLOSED.

