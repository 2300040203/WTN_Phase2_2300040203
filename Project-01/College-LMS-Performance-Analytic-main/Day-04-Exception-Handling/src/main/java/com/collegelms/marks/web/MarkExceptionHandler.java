package com.collegelms.marks.web;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.collegelms.marks.service.MarkExceptions.InvalidMarkException;
import com.collegelms.marks.service.MarkExceptions.MarkNotFoundException;

@RestControllerAdvice
public class MarkExceptionHandler {
    @ExceptionHandler(MarkNotFoundException.class)
    public ResponseEntity<Map<String, Object>> notFound(MarkNotFoundException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "NOT_FOUND", "message", exception.getMessage()));
    }

    @ExceptionHandler(InvalidMarkException.class)
    public ResponseEntity<Map<String, Object>> invalid(InvalidMarkException exception) {
        return ResponseEntity.badRequest().body(Map.of("error", "BAD_REQUEST", "message", exception.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> validation(MethodArgumentNotValidException exception) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors().forEach(error ->
                fieldErrors.put(error.getField(), error.getDefaultMessage()));
        return ResponseEntity.badRequest().body(Map.of("error", "VALIDATION_ERROR", "fieldErrors", fieldErrors));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> badRequest(IllegalArgumentException exception) {
        return ResponseEntity.badRequest().body(Map.of("error", "BAD_REQUEST", "message", exception.getMessage()));
    }
}
