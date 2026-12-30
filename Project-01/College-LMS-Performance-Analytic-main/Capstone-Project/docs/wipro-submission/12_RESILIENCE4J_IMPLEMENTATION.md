# 12. Resilience4J Implementation

Course enrollment uses the `studentService` circuit breaker. The live cycle was CLOSED, OPEN, HALF_OPEN, and CLOSED. OPEN fallback returned HTTP 500 and prevented enrollment mutation. JWT propagation was fixed so healthy downstream student validation can succeed.

