package com.fashionshop.platform.security.servicetoken;

import java.util.List;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

public class ServiceTokenAuthentication extends AbstractAuthenticationToken {

    public static final String ROLE = "SERVICE";

    private final ServicePrincipal principal;

    public ServiceTokenAuthentication(ServicePrincipal principal) {
        super(List.of(new SimpleGrantedAuthority("ROLE_" + ROLE)));
        this.principal = principal;
        setAuthenticated(true);
    }

    @Override
    public Object getCredentials() {
        return "";
    }

    @Override
    public ServicePrincipal getPrincipal() {
        return principal;
    }
}
