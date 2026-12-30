package com.huvvan.vehiclerental.booking;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Aspect
@Component
@Profile("test")
public class TestOutboxPauseAspect {
    @Around("execution(* com.huvvan.vehiclerental.booking.integration.VehicleBookingClient.markRented(..))")
    public Object pauseBeforeVehicleCall(ProceedingJoinPoint joinPoint) throws Throwable {
        Thread.sleep(30_000);
        return joinPoint.proceed();
    }
}
