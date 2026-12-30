package com.huvvan.vehiclerental.booking.entity;
import jakarta.persistence.*;import java.util.UUID;
@Entity @Table(name="vehicle_booking_locks") public class VehicleBookingLock { @Id @Column(name="vehicle_id") UUID vehicleId; protected VehicleBookingLock(){} public VehicleBookingLock(UUID id){vehicleId=id;} }
