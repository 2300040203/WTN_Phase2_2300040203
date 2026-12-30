package com.huvvan.vehiclerental.user.exception;

public final class UserExceptions {
    private UserExceptions(){}
    public static class ProfileNotFoundException extends RuntimeException { public ProfileNotFoundException(){super("Profile not found.");}}
    public static class DuplicateProfileException extends RuntimeException { public DuplicateProfileException(){super("A profile already exists for this account.");}}
    public static class InvalidRequestException extends RuntimeException { public InvalidRequestException(String m){super(m);}}
    public static class AuthenticationRequiredException extends RuntimeException { public AuthenticationRequiredException(){super("Authentication is required.");}}
}
