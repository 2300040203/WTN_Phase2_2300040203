package com.huvvan.vehiclerental.vehicle.dto.response;
import java.util.UUID;
public record ImageResponse(UUID id,String imageUrl,int displayOrder,boolean primaryImage){}
