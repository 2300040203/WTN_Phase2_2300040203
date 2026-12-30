package com.huvvan.vehiclerental.user.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.huvvan.vehiclerental.user.dto.request.*;
import com.huvvan.vehiclerental.user.dto.response.*;
import com.huvvan.vehiclerental.user.entity.*;
import com.huvvan.vehiclerental.user.exception.UserExceptions;
import com.huvvan.vehiclerental.user.mapper.UserProfileMapper;
import com.huvvan.vehiclerental.user.repository.UserProfileRepository;
import com.huvvan.vehiclerental.user.service.UserProfileService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.UUID;

@Service
public class UserProfileServiceImpl implements UserProfileService {
    private final UserProfileRepository repository;
    private final UserProfileMapper mapper;
    public UserProfileServiceImpl(UserProfileRepository repository, UserProfileMapper mapper) {
        this.repository=repository; this.mapper=mapper;
    }
    @Override @Transactional
    public UserProfileResponse create(UUID authUserId, CreateUserProfileRequest r) {
        if (repository.existsByAuthUserId(authUserId)) throw new UserExceptions.DuplicateProfileException();
        var p=new UserProfile(authUserId,r.firstName().trim(),r.lastName().trim(),r.email().trim().toLowerCase());
        applyCreate(p,r);
        try { repository.saveAndFlush(p); }
        catch (DataIntegrityViolationException ex) { throw new UserExceptions.DuplicateProfileException(); }
        return mapper.toResponse(p);
    }
    private void applyCreate(UserProfile p, CreateUserProfileRequest r) {
        p.setPhoneNumber(r.phoneNumber()); p.setDateOfBirth(r.dateOfBirth()); p.setGender(r.gender());
        p.setProfileImageUrl(r.profileImageUrl()); p.setAddressLine(r.addressLine()); p.setCity(r.city());
        p.setState(r.state()); p.setCountry(r.country()); p.setPostalCode(r.postalCode());
    }
    @Override @Transactional(readOnly=true)
    public UserProfileResponse getMine(UUID authUserId) {
        return mapper.toResponse(repository.findByAuthUserId(authUserId).orElseThrow(UserExceptions.ProfileNotFoundException::new));
    }
    @Override @Transactional
    public UserProfileResponse updateMine(UUID authUserId, UpdateUserProfileRequest r) {
        var p=repository.findByAuthUserId(authUserId).orElseThrow(UserExceptions.ProfileNotFoundException::new);
        p.setFirstName(r.firstName().trim()); p.setLastName(r.lastName().trim()); p.setEmail(r.email().trim().toLowerCase());
        p.setPhoneNumber(r.phoneNumber()); p.setDateOfBirth(r.dateOfBirth()); p.setGender(r.gender());
        p.setProfileImageUrl(r.profileImageUrl()); p.setAddressLine(r.addressLine()); p.setCity(r.city());
        p.setState(r.state()); p.setCountry(r.country()); p.setPostalCode(r.postalCode());
        return mapper.toResponse(p);
    }
    @Override @Transactional
    public UserProfileResponse patchMine(UUID authUserId, PatchUserProfileRequest r) {
        var p=repository.findByAuthUserId(authUserId).orElseThrow(UserExceptions.ProfileNotFoundException::new);
        setRequiredText(r.firstName(), "firstName", p::setFirstName, false);
        setRequiredText(r.lastName(), "lastName", p::setLastName, false);
        setRequiredText(r.email(), "email", v -> p.setEmail(v.toLowerCase()), true);
        setOptionalText(r.phoneNumber(), "phoneNumber", p::setPhoneNumber, 30);
        setOptionalDate(r.dateOfBirth(), p::setDateOfBirth);
        setOptionalText(r.gender(), "gender", p::setGender, 30);
        setOptionalText(r.profileImageUrl(), "profileImageUrl", p::setProfileImageUrl, 2048);
        setOptionalText(r.addressLine(), "addressLine", p::setAddressLine, 255);
        setOptionalText(r.city(), "city", p::setCity, 100);
        setOptionalText(r.state(), "state", p::setState, 100);
        setOptionalText(r.country(), "country", p::setCountry, 100);
        setOptionalText(r.postalCode(), "postalCode", p::setPostalCode, 20);
        return mapper.toResponse(p);
    }
    private void setRequiredText(JsonNode n,String name,java.util.function.Consumer<String> setter,boolean email) {
        if(n==null)return;
        if(n.isNull()||!n.isTextual()||n.asText().trim().isEmpty()) throw new UserExceptions.InvalidRequestException(name+" is invalid");
        String v=n.asText().trim();
        if(v.length()>100||(email&&v.length()>254)) throw new UserExceptions.InvalidRequestException(name+" is too long");
        if(email&&!v.matches("^[^@\\\\s]+@[^@\\\\s]+\\\\.[^@\\\\s]+$")) throw new UserExceptions.InvalidRequestException("email is invalid");
        setter.accept(v);
    }
    private void setOptionalText(JsonNode n,String name,java.util.function.Consumer<String> setter,int max) {
        if(n==null)return;
        if(n.isNull()){setter.accept(null);return;}
        if(!n.isTextual()||n.asText().length()>max) throw new UserExceptions.InvalidRequestException(name+" is invalid");
        setter.accept(n.asText().trim());
    }
    private void setOptionalDate(JsonNode n,java.util.function.Consumer<LocalDate> setter) {
        if(n==null)return;
        if(n.isNull()){setter.accept(null);return;}
        if(!n.isTextual()) throw new UserExceptions.InvalidRequestException("dateOfBirth is invalid");
        try { LocalDate d=LocalDate.parse(n.asText()); if(d.isAfter(LocalDate.now())) throw new IllegalArgumentException(); setter.accept(d); }
        catch(Exception ex){ throw new UserExceptions.InvalidRequestException("dateOfBirth is invalid");}
    }
    @Override @Transactional(readOnly=true)
    public UserProfileResponse getById(UUID id) {
        return mapper.toResponse(repository.findById(id).orElseThrow(UserExceptions.ProfileNotFoundException::new));
    }
    @Override @Transactional(readOnly=true)
    public Page<UserProfileResponse> list(String search,String city,ProfileStatus status,Pageable pageable) {
        return repository.search(search,city,status,pageable).map(mapper::toResponse);
    }
    @Override @Transactional
    public StatusResponse updateStatus(UUID id,ProfileStatus status) {
        var p=repository.findById(id).orElseThrow(UserExceptions.ProfileNotFoundException::new);
        p.setProfileStatus(status); return new StatusResponse(p.getId(),status,"Profile status updated.");
    }
    @Override @Transactional
    public StatusResponse deactivate(UUID authUserId) {
        var p=repository.findByAuthUserId(authUserId).orElseThrow(UserExceptions.ProfileNotFoundException::new);
        p.setProfileStatus(ProfileStatus.INACTIVE); return new StatusResponse(p.getId(),ProfileStatus.INACTIVE,"Profile deactivated.");
    }
}
