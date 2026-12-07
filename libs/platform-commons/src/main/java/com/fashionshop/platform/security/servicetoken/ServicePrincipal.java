package com.fashionshop.platform.security.servicetoken;

import java.util.UUID;
import org.springframework.security.core.AuthenticatedPrincipal;

/** @param userId khách hàng mà service gọi thay mặt (uid trong token); null với tác vụ hệ thống */
public record ServicePrincipal(String caller, UUID userId) implements AuthenticatedPrincipal {

    @Override
    public String getName() {
        return caller;
    }
}
