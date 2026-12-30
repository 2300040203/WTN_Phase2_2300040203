package com.huvvan.vehiclerental.booking.integration;

import java.math.BigDecimal;

public record VehicleBookingInfo(
        java.util.UUID vehicleId,
        String vehicleStatus,
        BigDecimal dailyRentalPrice,
        BigDecimal securityDeposit,
        String currencyCode,
        int minimumRentalDays,
        Integer maximumRentalDays,
        boolean eligible) {}
