package com.huvvan.vehiclerental.user.dto.response;

import com.huvvan.vehiclerental.user.entity.ProfileStatus;
import java.util.UUID;

public record StatusResponse(UUID id, ProfileStatus profileStatus, String message) {}
