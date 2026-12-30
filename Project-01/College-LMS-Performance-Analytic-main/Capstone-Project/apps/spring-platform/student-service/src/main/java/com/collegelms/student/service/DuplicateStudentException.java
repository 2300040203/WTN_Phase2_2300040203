package com.collegelms.student.service;

public class DuplicateStudentException extends DuplicateResourceException {
    public DuplicateStudentException(String message) {
        super(message);
    }
}
