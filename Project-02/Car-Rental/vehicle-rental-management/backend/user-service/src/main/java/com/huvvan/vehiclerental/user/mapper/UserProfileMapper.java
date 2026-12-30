package com.huvvan.vehiclerental.user.mapper;

import com.huvvan.vehiclerental.user.dto.response.UserProfileResponse;
import com.huvvan.vehiclerental.user.entity.UserProfile;
import org.springframework.stereotype.Component;

@Component
public class UserProfileMapper {
    public UserProfileResponse toResponse(UserProfile p) {
        return new UserProfileResponse(p.getId(), p.getAuthUserId(), p.getFirstName(),
            p.getLastName(), p.getEmail(), p.getPhoneNumber(), p.getDateOfBirth(),
            p.getGender(), p.getProfileImageUrl(), p.getAddressLine(), p.getCity(),
            p.getState(), p.getCountry(), p.getPostalCode(), p.getProfileStatus(),
            p.getCreatedAt(), p.getUpdatedAt());
    }
}
