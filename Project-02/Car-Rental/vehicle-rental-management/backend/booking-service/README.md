# Booking Service

Independent booking and rental lifecycle microservice.

- Application name: `BOOKING-SERVICE`
- Port: `8084`
- Database: `booking_db`
- Eureka: `http://localhost:8761/eureka/`

The service owns booking records, date overlap, pricing snapshots, lifecycle history and transactional outbox operations. Vehicle status is owned by Vehicle Service.

See [Booking Service architecture](../../documentation/architecture/booking-service.md).