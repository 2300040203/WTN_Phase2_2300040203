package com.huvvan.vehiclerental.user.dto.request;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record CreateUserProfileRequest(
    @NotBlank @Size(max=100) String firstName,
    @NotBlank @Size(max=100) String lastName,
    @NotBlank @Email @Size(max=254) String email,
    @Size(max=30) String phoneNumber,
    @Past LocalDate dateOfBirth,
    @Size(max=30) String gender,
    @Size(max=2048) String profileImageUrl,
    @Size(max=255) String addressLine,
    @Size(max=100) String city,
    @Size(max=100) String state,
    @Size(max=100) String country,
    @Size(max=20) String postalCode) {}
