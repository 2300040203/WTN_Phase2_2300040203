# Demo Walkthrough

1. Start PostgreSQL and the Fastify LMS API.
2. Start the dedicated Wipro MySQL and Redpanda containers.
3. Start Eureka on port 8761.
4. Start Student, Course and Marks services.
5. Start the API Gateway on port 8080.
6. Log in to Fastify as the seeded administrator.
7. Use the access token to call gateway Student, Course and Marks routes.
8. Create a temporary student, course and mark.
9. Verify the records in MySQL.
10. Verify the Eureka dashboard.
11. Delete only the temporary QA records.
12. Open Next.js and demonstrate existing LMS login and role workflows.
