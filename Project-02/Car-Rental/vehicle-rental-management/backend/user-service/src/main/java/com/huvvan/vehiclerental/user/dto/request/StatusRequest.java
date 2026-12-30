package com.huvvan.vehiclerental.user.dto.request;

import com.huvvan.vehiclerental.user.entity.ProfileStatus;
import jakarta.validation.constraints.NotNull;

public record StatusRequest(@NotNull ProfileStatus status) {}
