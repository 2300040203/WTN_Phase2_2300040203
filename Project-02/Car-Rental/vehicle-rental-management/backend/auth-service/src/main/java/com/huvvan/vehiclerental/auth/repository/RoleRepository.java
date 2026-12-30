package com.huvvan.vehiclerental.auth.repository;

import com.huvvan.vehiclerental.auth.entity.Role;
import com.huvvan.vehiclerental.auth.entity.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByName(RoleName name);
}
