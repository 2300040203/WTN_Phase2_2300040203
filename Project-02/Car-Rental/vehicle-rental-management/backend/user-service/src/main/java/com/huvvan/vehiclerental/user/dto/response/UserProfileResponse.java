package com.huvvan.vehiclerental.user.dto.response;

import com.huvvan.vehiclerental.user.entity.ProfileStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record UserProfileResponse(
    UUID id, UUID authUserId, String firstName, String lastName, String email,
    String phoneNumber, LocalDate dateOfBirth, String gender, String profileImageUrl,
    String addressLine, String city, String state, String country, String postalCode,
    ProfileStatus profileStatus, Instant createdAt, Instant updatedAt) {}
