package com.huvvan.vehiclerental.vehicle.entity;
import jakarta.persistence.*;
import java.math.BigDecimal;import java.time.Instant;import java.util.UUID;
@Entity @Table(name="vehicles",uniqueConstraints={@UniqueConstraint(name="uk_vehicles_registration",columnNames="registration_number"),@UniqueConstraint(name="uk_vehicles_vin",columnNames="vin")})
public class Vehicle {
 @Id @GeneratedValue(strategy=GenerationType.UUID) UUID id;
 @Column(name="registration_number",nullable=false,length=30) String registrationNumber;
 @Column(length=50) String vin;
 @Column(nullable=false,length=100) String brand;
 @Column(nullable=false,length=100) String model;
 @Column(length=100) String variant;
 @Column(name="manufacturing_year",nullable=false) int manufacturingYear;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=30) Category category;
 @Enumerated(EnumType.STRING) @Column(name="fuel_type",nullable=false,length=30) FuelType fuelType;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=30) Transmission transmission;
 @Column(name="seating_capacity",nullable=false) int seatingCapacity;
 @Column(name="engine_capacity_cc") Integer engineCapacityCc;
 @Column(precision=8,scale=2) BigDecimal mileage;
 @Column(length=50) String color;
 @Column(length=2000) String description;
 @Column(name="base_price_per_day",nullable=false,precision=12,scale=2) BigDecimal basePricePerDay;
 @Column(name="security_deposit",nullable=false,precision=12,scale=2) BigDecimal securityDeposit;
 @Column(name="current_odometer",nullable=false,precision=12,scale=2) BigDecimal currentOdometer=BigDecimal.ZERO;
 @Enumerated(EnumType.STRING) @Column(name="vehicle_status",nullable=false,length=20) VehicleStatus vehicleStatus=VehicleStatus.AVAILABLE;
 @Column(length=100) String city;@Column(length=100) String state;@Column(length=100) String country;
 @Column(name="currency_code",nullable=false,length=3) String currencyCode="INR";
 @Column(name="minimum_rental_days",nullable=false) int minimumRentalDays=1;
 @Column(name="maximum_rental_days") Integer maximumRentalDays;
 @Column(name="created_at",nullable=false,updatable=false) Instant createdAt=Instant.now();
 @Column(name="updated_at",nullable=false) Instant updatedAt=Instant.now();
 protected Vehicle(){}
 public Vehicle(String registrationNumber,String brand,String model,int year,Category category,FuelType fuel,Transmission transmission,int seats,BigDecimal price,BigDecimal deposit){
  this.registrationNumber=registrationNumber;this.brand=brand;this.model=model;this.manufacturingYear=year;this.category=category;this.fuelType=fuel;this.transmission=transmission;this.seatingCapacity=seats;this.basePricePerDay=price;this.securityDeposit=deposit;
 }
 @PreUpdate void update(){updatedAt=Instant.now();}
 public UUID getId(){return id;}public String getRegistrationNumber(){return registrationNumber;}public String getVin(){return vin;}public String getBrand(){return brand;}public String getModel(){return model;}public String getVariant(){return variant;}public int getManufacturingYear(){return manufacturingYear;}public Category getCategory(){return category;}public FuelType getFuelType(){return fuelType;}public Transmission getTransmission(){return transmission;}public int getSeatingCapacity(){return seatingCapacity;}public Integer getEngineCapacityCc(){return engineCapacityCc;}public BigDecimal getMileage(){return mileage;}public String getColor(){return color;}public String getDescription(){return description;}public BigDecimal getBasePricePerDay(){return basePricePerDay;}public BigDecimal getSecurityDeposit(){return securityDeposit;}public BigDecimal getCurrentOdometer(){return currentOdometer;}public VehicleStatus getVehicleStatus(){return vehicleStatus;}public String getCity(){return city;}public String getState(){return state;}public String getCountry(){return country;}public String getCurrencyCode(){return currencyCode;}public int getMinimumRentalDays(){return minimumRentalDays;}public Integer getMaximumRentalDays(){return maximumRentalDays;}public Instant getCreatedAt(){return createdAt;}public Instant getUpdatedAt(){return updatedAt;}
 public void setVin(String v){vin=v;}public void setVariant(String v){variant=v;}public void setEngineCapacityCc(Integer v){engineCapacityCc=v;}public void setMileage(BigDecimal v){mileage=v;}public void setColor(String v){color=v;}public void setDescription(String v){description=v;}public void setCity(String v){city=v;}public void setState(String v){state=v;}public void setCountry(String v){country=v;}public void setCurrencyCode(String v){currencyCode=v;}public void setMinimumRentalDays(int v){minimumRentalDays=v;}public void setMaximumRentalDays(Integer v){maximumRentalDays=v;}public void setVehicleStatus(VehicleStatus v){vehicleStatus=v;}public void setBrand(String v){brand=v;}public void setModel(String v){model=v;}public void setManufacturingYear(int v){manufacturingYear=v;}public void setCategory(Category v){category=v;}public void setFuelType(FuelType v){fuelType=v;}public void setTransmission(Transmission v){transmission=v;}public void setSeatingCapacity(int v){seatingCapacity=v;}public void setBasePricePerDay(BigDecimal v){basePricePerDay=v;}public void setSecurityDeposit(BigDecimal v){securityDeposit=v;}
}
