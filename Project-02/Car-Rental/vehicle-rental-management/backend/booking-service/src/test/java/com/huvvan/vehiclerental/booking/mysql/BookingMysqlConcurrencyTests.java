package com.huvvan.vehiclerental.booking.mysql;

import org.junit.jupiter.api.Test;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.*;

import java.sql.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers(disabledWithoutDocker = true)
class BookingMysqlConcurrencyTests {
    @org.testcontainers.junit.jupiter.Container
    static final MySQLContainer<?> MYSQL =
            new MySQLContainer<>("mysql:8.0")
                    .withDatabaseName("booking_test")
                    .withUsername("test")
                    .withPassword("test");

    @Test
    void concurrentFirstCoordinationRowCreationIsSafe() throws Exception {
        try (Connection connection = DriverManager.getConnection(
                MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())) {
            try (Statement statement = connection.createStatement()) {
                statement.execute("CREATE TABLE vehicle_booking_locks (vehicle_id BINARY(16) NOT NULL PRIMARY KEY)");
            }
            ExecutorService pool = Executors.newFixedThreadPool(2);
            AtomicInteger successes = new AtomicInteger();
            Callable<Void> insert = () -> {
                try (Connection tx = DriverManager.getConnection(
                        MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword());
                     PreparedStatement ps = tx.prepareStatement(
                             "INSERT INTO vehicle_booking_locks(vehicle_id) VALUES (?) ON DUPLICATE KEY UPDATE vehicle_id=vehicle_id")) {
                    ps.setBytes(1, new byte[]{1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16});
                    ps.executeUpdate();
                    successes.incrementAndGet();
                }
                return null;
            };
            pool.submit(insert).get();
            pool.submit(insert).get();
            pool.shutdown();
            assertThat(successes).hasValue(2);
            try (PreparedStatement count = connection.prepareStatement(
                    "SELECT COUNT(*) FROM vehicle_booking_locks")) {
                ResultSet rs = count.executeQuery();
                rs.next();
                assertThat(rs.getInt(1)).isEqualTo(1);
            }
        }
    }
}
