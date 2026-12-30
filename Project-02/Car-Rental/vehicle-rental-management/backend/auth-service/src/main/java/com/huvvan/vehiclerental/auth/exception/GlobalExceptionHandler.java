package com.huvvan.vehiclerental.auth.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, Object>> validation(
            MethodArgumentNotValidException exception, HttpServletRequest request) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError error : exception.getBindingResult().getFieldErrors()) {
            fieldErrors.putIfAbsent(error.getField(), error.getDefaultMessage());
        }
        return ResponseEntity.badRequest().body(errorBody(
                HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                "Request validation failed.", request, fieldErrors));
    }

    @ExceptionHandler(AuthExceptions.DuplicateEmailException.class)
    ResponseEntity<Map<String, Object>> duplicateEmail(
            AuthExceptions.DuplicateEmailException exception, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(errorBody(HttpStatus.CONFLICT, "DUPLICATE_EMAIL",
                        exception.getMessage(), request, null));
    }

    @ExceptionHandler(AuthExceptions.DuplicateUsernameException.class)
    ResponseEntity<Map<String, Object>> duplicateUsername(
            AuthExceptions.DuplicateUsernameException exception, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(errorBody(HttpStatus.CONFLICT, "DUPLICATE_USERNAME",
                        exception.getMessage(), request, null));
    }

    @ExceptionHandler({
            AuthExceptions.InvalidCredentialsException.class,
            AuthExceptions.InvalidRefreshTokenException.class
    })
    ResponseEntity<Map<String, Object>> unauthorized(RuntimeException exception,
                                                    HttpServletRequest request) {
        String code = exception instanceof AuthExceptions.InvalidRefreshTokenException
                ? "INVALID_REFRESH_TOKEN" : "INVALID_CREDENTIALS";
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(errorBody(HttpStatus.UNAUTHORIZED, code,
                        exception.getMessage(), request, null));
    }

    @ExceptionHandler(AuthExceptions.AccountLockedException.class)
    ResponseEntity<Map<String, Object>> locked(
            AuthExceptions.AccountLockedException exception, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.LOCKED)
                .body(errorBody(HttpStatus.LOCKED, "ACCOUNT_LOCKED",
                        exception.getMessage(), request, null));
    }

    @ExceptionHandler(AuthExceptions.ExpiredRefreshTokenException.class)
    ResponseEntity<Map<String, Object>> expired(
            AuthExceptions.ExpiredRefreshTokenException exception, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.GONE)
                .body(errorBody(HttpStatus.GONE, "REFRESH_TOKEN_EXPIRED",
                        exception.getMessage(), request, null));
    }

    private Map<String, Object> errorBody(HttpStatus status, String code,
                                          String message, HttpServletRequest request,
                                          Map<String, String> fieldErrors) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("code", code);
        body.put("message", message);
        body.put("path", request.getRequestURI());
        if (fieldErrors != null) body.put("fieldErrors", fieldErrors);
        return body;
    }
}
