package com.collegelms.marks.service;

public final class MarkExceptions {
    private MarkExceptions() {}

    public static class MarkNotFoundException extends RuntimeException {
        public MarkNotFoundException(String message) { super(message); }
    }

    public static class InvalidMarkException extends RuntimeException {
        public InvalidMarkException(String message) { super(message); }
    }
}
