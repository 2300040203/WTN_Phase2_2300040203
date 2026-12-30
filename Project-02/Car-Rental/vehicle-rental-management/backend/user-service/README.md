# User Service

Independent Spring Boot profile microservice.

- Application name: `USER-SERVICE`
- Port: `8082`
- Database: `user_db`
- Eureka: `http://localhost:8761/eureka/`

The profile `email` is an independent contact email. It is supplied during profile creation and can be updated through profile APIs. It does not change the Auth Service login email.

See [User Service architecture](../../documentation/architecture/user-service.md).