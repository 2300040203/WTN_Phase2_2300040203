package com.huvvan.vehiclerental.booking.integration;

import java.util.UUID;

public interface VehicleBookingClient {
    VehicleBookingInfo getBookingInfo(UUID vehicleId);
    String markRented(UUID vehicleId, String operationId, String payloadHash,
                      UUID bookingId, String bookingReference, UUID changedBy,
                      String reason);
    String releaseAfterReturn(UUID vehicleId, String operationId, String payloadHash,
                              UUID bookingId, String bookingReference, UUID changedBy,
                              String reason, String actualReturnAt);
}
