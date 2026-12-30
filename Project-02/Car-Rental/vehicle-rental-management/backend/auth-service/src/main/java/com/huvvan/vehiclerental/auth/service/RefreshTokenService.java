package com.huvvan.vehiclerental.auth.service;

import com.huvvan.vehiclerental.auth.entity.RefreshToken;
import com.huvvan.vehiclerental.auth.entity.User;

public interface RefreshTokenService {
    String create(User user);
    RefreshToken validate(String rawToken);
    void revoke(String rawToken);
    String hash(String rawToken);
}
