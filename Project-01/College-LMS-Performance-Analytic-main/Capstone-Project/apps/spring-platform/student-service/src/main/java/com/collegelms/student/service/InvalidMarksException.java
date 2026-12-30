package com.collegelms.student.service;

public class InvalidMarksException extends IllegalArgumentException {
    public InvalidMarksException(String message) {
        super(message);
    }
}
