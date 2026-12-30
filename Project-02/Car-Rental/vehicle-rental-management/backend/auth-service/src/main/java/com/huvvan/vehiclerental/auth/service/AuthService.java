package com.huvvan.vehiclerental.auth.service;

import com.huvvan.vehiclerental.auth.dto.*;

public interface AuthService {
    RegistrationResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    AuthResponse refresh(RefreshRequest request);
    void logout(LogoutRequest request);
}
