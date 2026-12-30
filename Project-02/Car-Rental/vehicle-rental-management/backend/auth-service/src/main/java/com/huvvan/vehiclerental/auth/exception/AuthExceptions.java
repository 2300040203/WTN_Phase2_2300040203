package com.huvvan.vehiclerental.auth.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

public final class AuthExceptions {
    private AuthExceptions() {}

    @ResponseStatus(HttpStatus.CONFLICT)
    public static class DuplicateEmailException extends RuntimeException {
        public DuplicateEmailException() { super("Email is already registered."); }
    }

    @ResponseStatus(HttpStatus.CONFLICT)
    public static class DuplicateUsernameException extends RuntimeException {
        public DuplicateUsernameException() { super("Username is already registered."); }
    }

    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public static class InvalidCredentialsException extends RuntimeException {
        public InvalidCredentialsException() { super("Username or password is invalid."); }
    }

    @ResponseStatus(HttpStatus.LOCKED)
    public static class AccountLockedException extends RuntimeException {
        public AccountLockedException() { super("Account is locked."); }
    }

    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public static class InvalidRefreshTokenException extends RuntimeException {
        public InvalidRefreshTokenException() { super("Refresh token is invalid or revoked."); }
    }

    @ResponseStatus(HttpStatus.GONE)
    public static class ExpiredRefreshTokenException extends RuntimeException {
        public ExpiredRefreshTokenException() { super("Refresh token has expired."); }
    }
}
