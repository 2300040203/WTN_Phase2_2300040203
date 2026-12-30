# Resilience4J Test Evidence

The Course Service `studentService` circuit breaker uses a 5-call sliding window, 3 minimum calls, 50% failure threshold and 10-second open state.

Verified live states:
- CLOSED: successful student enrollment
- OPEN: student-service outage produced fallback 500 and prevented mutation
- HALF_OPEN: observed after open duration
- CLOSED: successful calls restored normal state
