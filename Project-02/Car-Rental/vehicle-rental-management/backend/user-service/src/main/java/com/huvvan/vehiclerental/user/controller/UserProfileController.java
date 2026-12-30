package com.huvvan.vehiclerental.user.controller;

import com.huvvan.vehiclerental.user.dto.request.*;
import com.huvvan.vehiclerental.user.dto.response.*;
import com.huvvan.vehiclerental.user.entity.ProfileStatus;
import com.huvvan.vehiclerental.user.security.AuthenticatedUser;
import com.huvvan.vehiclerental.user.service.UserProfileService;
import jakarta.validation.Valid;
import org.springframework.data.domain.*;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController @RequestMapping("/api/users")
public class UserProfileController {
    private final UserProfileService service;
    public UserProfileController(UserProfileService service){this.service=service;}
    @PostMapping("/profile") public ResponseEntity<UserProfileResponse> create(@AuthenticationPrincipal AuthenticatedUser u,@Valid @RequestBody CreateUserProfileRequest r){
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(u.authUserId(),r));}
    @GetMapping("/me") public UserProfileResponse mine(@AuthenticationPrincipal AuthenticatedUser u){return service.getMine(u.authUserId());}
    @PutMapping("/me") public UserProfileResponse put(@AuthenticationPrincipal AuthenticatedUser u,@Valid @RequestBody UpdateUserProfileRequest r){return service.updateMine(u.authUserId(),r);}
    @PatchMapping("/me") public UserProfileResponse patch(@AuthenticationPrincipal AuthenticatedUser u,@RequestBody PatchUserProfileRequest r){return service.patchMine(u.authUserId(),r);}
    @GetMapping("/{id}") @PreAuthorize("hasRole('ADMIN')") public UserProfileResponse get(@PathVariable UUID id){return service.getById(id);}
    @GetMapping @PreAuthorize("hasRole('ADMIN')") public Page<UserProfileResponse> list(@RequestParam(required=false)String search,@RequestParam(required=false)String city,@RequestParam(required=false)ProfileStatus status,@PageableDefault(size=10,sort="createdAt",direction=Sort.Direction.DESC)Pageable pageable){return service.list(search,city,status,pageable);}
    @PatchMapping("/{id}/status") @PreAuthorize("hasRole('ADMIN')") public StatusResponse status(@PathVariable UUID id,@Valid @RequestBody StatusRequest r){return service.updateStatus(id,r.status());}
    @DeleteMapping("/me") public StatusResponse deactivate(@AuthenticationPrincipal AuthenticatedUser u){return service.deactivate(u.authUserId());}
}
