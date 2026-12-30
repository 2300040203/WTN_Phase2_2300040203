package com.huvvan.vehiclerental.auth.service.impl;

import com.huvvan.vehiclerental.auth.dto.*;
import com.huvvan.vehiclerental.auth.entity.RoleName;
import com.huvvan.vehiclerental.auth.entity.User;
import com.huvvan.vehiclerental.auth.exception.AuthExceptions;
import com.huvvan.vehiclerental.auth.repository.RoleRepository;
import com.huvvan.vehiclerental.auth.repository.UserRepository;
import com.huvvan.vehiclerental.auth.security.JwtService;
import com.huvvan.vehiclerental.auth.service.AuthService;
import com.huvvan.vehiclerental.auth.service.RefreshTokenService;
import org.springframework.security.authentication.*;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AuthServiceImpl implements AuthService {
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final long refreshTokenExpirySeconds;

    public AuthServiceImpl(UserRepository userRepository,
                           RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder,
                           AuthenticationManager authenticationManager,
                           JwtService jwtService,
                           RefreshTokenService refreshTokenService,
                           @Value("${security.refresh-token.expiry-seconds:2592000}")
                           long refreshTokenExpirySeconds) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.refreshTokenExpirySeconds = refreshTokenExpirySeconds;
    }

    @Override
    @Transactional
    public RegistrationResponse register(RegisterRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new AuthExceptions.DuplicateEmailException();
        }
        if (userRepository.existsByUsernameIgnoreCase(request.username())) {
            throw new AuthExceptions.DuplicateUsernameException();
        }
        var customerRole = roleRepository.findByName(RoleName.CUSTOMER)
                .orElseThrow(() -> new IllegalStateException("CUSTOMER role is not initialized"));
        var user = new User(
                request.username().trim(),
                request.email().trim().toLowerCase(),
                passwordEncoder.encode(request.password()));
        user.addRole(customerRole);
        userRepository.saveAndFlush(user);
        return new RegistrationResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                Set.of(RoleName.CUSTOMER.name()),
                user.getCreatedAt());
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.usernameOrEmail().trim(),
                            request.password()));
        } catch (LockedException exception) {
            throw new AuthExceptions.AccountLockedException();
        } catch (DisabledException exception) {
            throw new AuthExceptions.InvalidCredentialsException();
        } catch (AuthenticationException exception) {
            throw new AuthExceptions.InvalidCredentialsException();
        }

        var user = userRepository.findByUsername(request.usernameOrEmail().trim())
                .or(() -> userRepository.findByEmail(request.usernameOrEmail().trim()))
                .orElseThrow(AuthExceptions.InvalidCredentialsException::new);
        if (user.isLocked()) throw new AuthExceptions.AccountLockedException();
        if (!user.isEnabled()) throw new AuthExceptions.InvalidCredentialsException();

        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = refreshTokenService.create(user);
        return toAuthResponse(
                user,
                accessToken,
                refreshToken,
                Instant.now().plusSeconds(refreshTokenExpirySeconds));
    }

    @Override
    @Transactional
    public AuthResponse refresh(RefreshRequest request) {
        var refreshToken = refreshTokenService.validate(request.refreshToken());
        if (refreshToken.isRevoked()) {
            throw new AuthExceptions.InvalidRefreshTokenException();
        }
        User user = refreshToken.getUser();
        if (user.isLocked()) throw new AuthExceptions.AccountLockedException();
        if (!user.isEnabled()) throw new AuthExceptions.InvalidCredentialsException();

        String accessToken = jwtService.generateAccessToken(user);
        String newRefreshToken = refreshTokenService.create(user);
        return toAuthResponse(
                user,
                accessToken,
                newRefreshToken,
                Instant.now().plusSeconds(refreshTokenExpirySeconds));
    }

    @Override
    @Transactional
    public void logout(LogoutRequest request) {
        refreshTokenService.revoke(request.refreshToken());
    }

    private AuthResponse toAuthResponse(User user, String accessToken,
                                        String refreshToken, Instant refreshExpiry) {
        Set<String> roles = user.getRoles().stream()
                .map(role -> role.getName().name())
                .collect(Collectors.toSet());
        return new AuthResponse(
                user.getId(),
                user.getUsername(),
                roles,
                accessToken,
                jwtService.getAccessTokenExpirySeconds(),
                refreshToken,
                refreshExpiry);
    }
}
