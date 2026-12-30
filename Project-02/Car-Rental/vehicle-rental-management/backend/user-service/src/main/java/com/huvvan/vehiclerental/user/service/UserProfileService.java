package com.huvvan.vehiclerental.user.service;

import com.huvvan.vehiclerental.user.dto.request.*;
import com.huvvan.vehiclerental.user.dto.response.*;
import com.huvvan.vehiclerental.user.entity.ProfileStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.UUID;

public interface UserProfileService {
    UserProfileResponse create(UUID authUserId, CreateUserProfileRequest request);
    UserProfileResponse getMine(UUID authUserId);
    UserProfileResponse updateMine(UUID authUserId, UpdateUserProfileRequest request);
    UserProfileResponse patchMine(UUID authUserId, PatchUserProfileRequest request);
    UserProfileResponse getById(UUID id);
    Page<UserProfileResponse> list(String search, String city, ProfileStatus status, Pageable pageable);
    StatusResponse updateStatus(UUID id, ProfileStatus status);
    StatusResponse deactivate(UUID authUserId);
}
