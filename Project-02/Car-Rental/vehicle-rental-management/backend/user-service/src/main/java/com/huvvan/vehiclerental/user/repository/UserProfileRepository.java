package com.huvvan.vehiclerental.user.repository;

import com.huvvan.vehiclerental.user.entity.ProfileStatus;
import com.huvvan.vehiclerental.user.entity.UserProfile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface UserProfileRepository extends JpaRepository<UserProfile, UUID> {
    Optional<UserProfile> findByAuthUserId(UUID authUserId);
    boolean existsByAuthUserId(UUID authUserId);
    @Query("""
      select p from UserProfile p where
      (:search is null or lower(p.firstName) like lower(concat('%', :search, '%'))
       or lower(p.lastName) like lower(concat('%', :search, '%'))
       or lower(p.email) like lower(concat('%', :search, '%')))
      and (:city is null or lower(p.city) = lower(:city))
      and (:status is null or p.profileStatus = :status)
      """)
    Page<UserProfile> search(@Param("search") String search, @Param("city") String city,
                             @Param("status") ProfileStatus status, Pageable pageable);
}
