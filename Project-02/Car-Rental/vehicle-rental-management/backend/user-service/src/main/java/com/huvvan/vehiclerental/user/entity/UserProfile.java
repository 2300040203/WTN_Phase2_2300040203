package com.huvvan.vehiclerental.user.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "user_profiles", uniqueConstraints =
        @UniqueConstraint(name = "uk_user_profiles_auth_user_id", columnNames = "auth_user_id"))
public class UserProfile {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @Column(name = "auth_user_id", nullable = false, updatable = false) private UUID authUserId;
    @Column(name = "first_name", nullable = false, length = 100) private String firstName;
    @Column(name = "last_name", nullable = false, length = 100) private String lastName;
    @Column(nullable = false, length = 254) private String email;
    @Column(name = "phone_number", length = 30) private String phoneNumber;
    @Column(name = "date_of_birth") private LocalDate dateOfBirth;
    @Column(length = 30) private String gender;
    @Column(name = "profile_image_url", length = 2048) private String profileImageUrl;
    @Column(name = "address_line", length = 255) private String addressLine;
    @Column(length = 100) private String city;
    @Column(length = 100) private String state;
    @Column(length = 100) private String country;
    @Column(name = "postal_code", length = 20) private String postalCode;
    @Enumerated(EnumType.STRING)
    @Column(name = "profile_status", nullable = false, length = 20) private ProfileStatus profileStatus = ProfileStatus.ACTIVE;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt = Instant.now();
    @Column(name = "updated_at", nullable = false) private Instant updatedAt = Instant.now();
    protected UserProfile() {}
    public UserProfile(UUID authUserId, String firstName, String lastName, String email) {
        this.authUserId = authUserId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
    }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }
    public UUID getId() { return id; }
    public UUID getAuthUserId() { return authUserId; }
    public String getFirstName() { return firstName; }
    public String getLastName() { return lastName; }
    public String getEmail() { return email; }
    public String getPhoneNumber() { return phoneNumber; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public String getGender() { return gender; }
    public String getProfileImageUrl() { return profileImageUrl; }
    public String getAddressLine() { return addressLine; }
    public String getCity() { return city; }
    public String getState() { return state; }
    public String getCountry() { return country; }
    public String getPostalCode() { return postalCode; }
    public ProfileStatus getProfileStatus() { return profileStatus; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setFirstName(String v) { firstName=v; }
    public void setLastName(String v) { lastName=v; }
    public void setEmail(String v) { email=v; }
    public void setPhoneNumber(String v) { phoneNumber=v; }
    public void setDateOfBirth(LocalDate v) { dateOfBirth=v; }
    public void setGender(String v) { gender=v; }
    public void setProfileImageUrl(String v) { profileImageUrl=v; }
    public void setAddressLine(String v) { addressLine=v; }
    public void setCity(String v) { city=v; }
    public void setState(String v) { state=v; }
    public void setCountry(String v) { country=v; }
    public void setPostalCode(String v) { postalCode=v; }
    public void setProfileStatus(ProfileStatus v) { profileStatus=v; }
}
