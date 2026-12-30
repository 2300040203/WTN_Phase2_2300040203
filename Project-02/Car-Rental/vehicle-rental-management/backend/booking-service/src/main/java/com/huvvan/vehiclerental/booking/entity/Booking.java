package com.huvvan.vehiclerental.booking.entity;
import jakarta.persistence.*;import java.math.BigDecimal;import java.time.*;import java.util.UUID;
@Entity @Table(name="bookings",uniqueConstraints=@UniqueConstraint(name="uk_bookings_reference",columnNames="booking_reference"))
public class Booking {
 @Id @GeneratedValue(strategy=GenerationType.UUID) UUID id;
 @Column(name="booking_reference",nullable=false,length=40) String bookingReference;
 @Column(name="customer_id",nullable=false) UUID customerId;
 @Column(name="vehicle_id",nullable=false) UUID vehicleId;
 @Column(name="start_date",nullable=false) LocalDate startDate;
 @Column(name="end_date",nullable=false) LocalDate endDate;
 @Column(name="pickup_location",nullable=false,length=255) String pickupLocation;
 @Column(name="return_location",nullable=false,length=255) String returnLocation;
 @Column(name="daily_rate",nullable=false,precision=12,scale=2) BigDecimal dailyRate;
 @Column(name="rental_days",nullable=false) int rentalDays;
 @Column(name="base_rental_amount",nullable=false,precision=12,scale=2) BigDecimal baseRentalAmount;
 @Column(name="security_deposit",nullable=false,precision=12,scale=2) BigDecimal securityDeposit;
 @Column(name="total_amount",nullable=false,precision=12,scale=2) BigDecimal totalAmount;
 @Column(name="currency_code",nullable=false,length=3) String currencyCode;
 @Enumerated(EnumType.STRING) @Column(name="booking_status",nullable=false,length=20) BookingStatus bookingStatus=BookingStatus.PENDING;
 @Column(name="cancellation_reason",length=500) String cancellationReason;
 @Column(name="rental_time_zone",nullable=false,length=50) String rentalTimeZone;
 @Column(name="actual_pickup_at") Instant actualPickupAt;
 @Column(name="actual_return_at") Instant actualReturnAt;
 @Column(name="created_at",nullable=false,updatable=false) Instant createdAt=Instant.now();
 @Column(name="updated_at",nullable=false) Instant updatedAt=Instant.now();
 protected Booking(){}
 public Booking(String ref,UUID customer,UUID vehicle,LocalDate start,LocalDate end,String pickup,String ret,BigDecimal rate,int days,BigDecimal base,BigDecimal deposit,String currency,String tz){bookingReference=ref;customerId=customer;vehicleId=vehicle;startDate=start;endDate=end;pickupLocation=pickup;returnLocation=ret;dailyRate=rate;rentalDays=days;baseRentalAmount=base;securityDeposit=deposit;totalAmount=base.add(deposit);currencyCode=currency;rentalTimeZone=tz;}
 @PreUpdate void update(){updatedAt=Instant.now();}
 public UUID getId(){return id;}public String getBookingReference(){return bookingReference;}public UUID getCustomerId(){return customerId;}public UUID getVehicleId(){return vehicleId;}public LocalDate getStartDate(){return startDate;}public LocalDate getEndDate(){return endDate;}public String getPickupLocation(){return pickupLocation;}public String getReturnLocation(){return returnLocation;}public BigDecimal getDailyRate(){return dailyRate;}public int getRentalDays(){return rentalDays;}public BigDecimal getBaseRentalAmount(){return baseRentalAmount;}public BigDecimal getSecurityDeposit(){return securityDeposit;}public BigDecimal getTotalAmount(){return totalAmount;}public String getCurrencyCode(){return currencyCode;}public BookingStatus getBookingStatus(){return bookingStatus;}public String getRentalTimeZone(){return rentalTimeZone;}public Instant getActualPickupAt(){return actualPickupAt;}public Instant getActualReturnAt(){return actualReturnAt;}public Instant getCreatedAt(){return createdAt;}
 public void setBookingStatus(BookingStatus s){bookingStatus=s;}public void setCancellationReason(String s){cancellationReason=s;}public void setActualPickupAt(Instant i){actualPickupAt=i;}public void setActualReturnAt(Instant i){actualReturnAt=i;}
}
