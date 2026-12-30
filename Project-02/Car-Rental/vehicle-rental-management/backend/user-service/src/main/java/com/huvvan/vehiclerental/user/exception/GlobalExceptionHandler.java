package com.huvvan.vehiclerental.user.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import java.time.Instant;
import java.util.*;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String,Object>> invalid(MethodArgumentNotValidException ex,HttpServletRequest r){
        return response(HttpStatus.BAD_REQUEST,"VALIDATION_ERROR","Request validation failed.",r,null);
    }
    @ExceptionHandler({HttpMessageNotReadableException.class,MethodArgumentTypeMismatchException.class,
        UserExceptions.InvalidRequestException.class})
    ResponseEntity<Map<String,Object>> bad(RuntimeException ex,HttpServletRequest r){
        return response(HttpStatus.BAD_REQUEST,"INVALID_REQUEST",ex.getMessage(),r,null);
    }
    @ExceptionHandler(UserExceptions.ProfileNotFoundException.class)
    ResponseEntity<Map<String,Object>> missing(UserExceptions.ProfileNotFoundException ex,HttpServletRequest r){
        return response(HttpStatus.NOT_FOUND,"PROFILE_NOT_FOUND",ex.getMessage(),r,null);
    }
    @ExceptionHandler({UserExceptions.DuplicateProfileException.class,DataIntegrityViolationException.class})
    ResponseEntity<Map<String,Object>> duplicate(RuntimeException ex,HttpServletRequest r){
        return response(HttpStatus.CONFLICT,"DUPLICATE_PROFILE","A profile already exists for this account.",r,null);
    }
    private ResponseEntity<Map<String,Object>> response(HttpStatus s,String code,String m,HttpServletRequest r,Object details){
        var b=new LinkedHashMap<String,Object>(); b.put("timestamp",Instant.now().toString()); b.put("status",s.value());
        b.put("error",s.getReasonPhrase()); b.put("code",code); b.put("message",m); b.put("path",r.getRequestURI());
        if(details!=null)b.put("details",details); return ResponseEntity.status(s).body(b);
    }
}
