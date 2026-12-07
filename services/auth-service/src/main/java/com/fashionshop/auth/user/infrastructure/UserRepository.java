package com.fashionshop.auth.user.infrastructure;

import com.fashionshop.auth.user.domain.User;
import com.fashionshop.auth.user.domain.UserStatus;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    /** {@code emailPattern} là mẫu LIKE, các ký tự !, % và _ đã được escape bằng {@code !}. */
    @Query("""
            select u from User u
            where (:status is null or u.status = :status)
              and (:emailPattern is null or u.email like :emailPattern escape '!')
            """)
    Page<User> search(UserStatus status, String emailPattern, Pageable pageable);
}
