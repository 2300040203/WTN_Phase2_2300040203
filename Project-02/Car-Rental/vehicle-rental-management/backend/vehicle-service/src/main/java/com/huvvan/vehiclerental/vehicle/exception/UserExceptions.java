package com.huvvan.vehiclerental.vehicle.exception;
public final class UserExceptions {
 public static class VehicleNotFoundException extends RuntimeException{public VehicleNotFoundException(){super("Vehicle not found.");}}
 public static class DuplicateException extends RuntimeException{public DuplicateException(String m){super(m);}}
 public static class InvalidRequestException extends RuntimeException{public InvalidRequestException(String m){super(m);}}
 public static class InvalidTransitionException extends RuntimeException{public InvalidTransitionException(String m){super(m);}}
 public static class MaintenanceNotFoundException extends RuntimeException{public MaintenanceNotFoundException(){super("Maintenance record not found.");}}
 public static class ForbiddenException extends RuntimeException{public ForbiddenException(){super("Access is forbidden.");}}
}
