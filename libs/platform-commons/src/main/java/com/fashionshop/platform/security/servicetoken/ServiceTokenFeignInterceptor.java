package com.fashionshop.platform.security.servicetoken;

import com.fashionshop.platform.security.CurrentUser;
import feign.RequestInterceptor;
import feign.RequestTemplate;
import feign.Target;
import java.net.URI;
import org.springframework.http.HttpHeaders;

/** Lấy người dùng từ thread hiện tại, nên phải gọi Feign trên thread của request (xem README platform-commons). */
public class ServiceTokenFeignInterceptor implements RequestInterceptor {

    private final ServiceTokenIssuer issuer;

    public ServiceTokenFeignInterceptor(ServiceTokenIssuer issuer) {
        this.issuer = issuer;
    }

    @Override
    public void apply(RequestTemplate template) {
        Target<?> target = template.feignTarget();
        String basePath = target == null ? "" : URI.create(target.url()).getPath();
        if (target == null || !(basePath + template.path()).startsWith("/internal/")) {
            return;
        }
        String token = issuer.issue(target.name(), CurrentUser.currentUserId().orElse(null));
        template.removeHeader(HttpHeaders.AUTHORIZATION);
        template.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }
}
