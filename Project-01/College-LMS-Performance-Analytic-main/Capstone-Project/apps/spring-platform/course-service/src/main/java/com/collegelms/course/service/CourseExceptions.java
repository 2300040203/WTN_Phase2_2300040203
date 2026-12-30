package com.collegelms.course.service;

public final class CourseExceptions {
    private CourseExceptions() {}

    public static class CourseNotFoundException extends RuntimeException {
        public CourseNotFoundException(String message) { super(message); }
    }

    public static class DuplicateCourseException extends RuntimeException {
        public DuplicateCourseException(String message) { super(message); }
    }
}
