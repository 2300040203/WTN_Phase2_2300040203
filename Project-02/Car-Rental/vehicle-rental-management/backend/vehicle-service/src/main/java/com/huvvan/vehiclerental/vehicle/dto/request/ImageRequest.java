package com.huvvan.vehiclerental.vehicle.dto.request;
import jakarta.validation.constraints.*;
public record ImageRequest(@NotBlank @Size(max=2048) @Pattern(regexp="^https?://.+") String imageUrl,@Min(0) int displayOrder,boolean primaryImage){}
