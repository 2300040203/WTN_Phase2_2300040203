package com.huvvan.vehiclerental.user.security;

import java.security.Principal;
import java.util.UUID;

public record AuthenticatedUser(UUID authUserId, String username) implements Principal {
    @Override public String getName(){return username;}
}
