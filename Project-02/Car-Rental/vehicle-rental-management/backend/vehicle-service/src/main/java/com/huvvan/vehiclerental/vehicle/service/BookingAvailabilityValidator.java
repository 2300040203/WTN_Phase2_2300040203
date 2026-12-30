package com.huvvan.vehiclerental.vehicle.service;

import java.util.UUID;

@FunctionalInterface
public interface BookingAvailabilityValidator {
    boolean hasActiveReservationOrRental(UUID vehicleId);
}
