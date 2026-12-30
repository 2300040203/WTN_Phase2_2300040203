package com.huvvan.vehiclerental.user.dto.request;

import com.fasterxml.jackson.databind.JsonNode;

public record PatchUserProfileRequest(
    JsonNode firstName, JsonNode lastName, JsonNode email, JsonNode phoneNumber,
    JsonNode dateOfBirth, JsonNode gender, JsonNode profileImageUrl,
    JsonNode addressLine, JsonNode city, JsonNode state, JsonNode country,
    JsonNode postalCode) {}
