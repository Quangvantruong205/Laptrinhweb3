package com.fashionshop.gateway.route;

import com.fashionshop.platform.logging.Correlation;
import java.net.ConnectException;
import org.springframework.cloud.gateway.route.builder.GatewayFilterSpec;
import org.springframework.cloud.gateway.route.builder.UriSpec;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;

final class RouteDefaults {

    private RouteDefaults() {}

    // Service cũng gắn các header này và gateway nối thêm header của mình, nên phải bỏ trùng.
    // GET không tới được instance (vừa tắt, cache cũ) thì thử lại một lần ở instance khác.
    static UriSpec filters(GatewayFilterSpec filters) {
        return filters.dedupeResponseHeader(HttpHeaders.VARY + " " + Correlation.HEADER, "RETAIN_UNIQUE")
                .retry(retry -> retry.setRetries(1)
                        .setMethods(HttpMethod.GET)
                        .setSeries()
                        .setExceptions(ConnectException.class));
    }
}
