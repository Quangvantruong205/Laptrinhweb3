package com.fashionshop.auth.role.infrastructure;

import com.fashionshop.auth.role.domain.Role;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleRepository extends JpaRepository<Role, UUID> {

    Optional<Role> findByCode(String code);

    default Role require(String code) {
        return findByCode(code)
                .orElseThrow(() -> new IllegalStateException("Role " + code + " is missing: Flyway V2 seeds it"));
    }
}
