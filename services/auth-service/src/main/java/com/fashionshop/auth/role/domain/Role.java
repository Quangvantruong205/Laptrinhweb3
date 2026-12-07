package com.fashionshop.auth.role.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "roles")
public class Role {

    public static final String USER = "ROLE_USER";
    public static final String ADMIN = "ROLE_ADMIN";

    private static final String PREFIX = "ROLE_";

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    private UUID id;

    @Column(name = "role_code", nullable = false, unique = true, length = 40)
    private String code;

    @Column(length = 150)
    private String description;

    protected Role() {}

    public UUID getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    /** Tên quyền trong token và API, không có tiền tố ROLE_. */
    public String claimName() {
        return code.startsWith(PREFIX) ? code.substring(PREFIX.length()) : code;
    }
}
