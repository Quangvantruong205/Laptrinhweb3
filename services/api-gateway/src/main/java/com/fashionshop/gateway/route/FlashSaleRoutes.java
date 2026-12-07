package com.fashionshop.gateway.route;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Tắt công tắc Flash Sale thì các đường dẫn này trả 404, phần lõi không bị ảnh hưởng. */
@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "fashion.features.flash-sale.enabled", havingValue = "true", matchIfMissing = true)
class FlashSaleRoutes {

    static final String CHECKOUT_PATH = "/api/v1/orders/flash-sale";

    @Bean
    RouteLocator flashSaleRouteLocator(RouteLocatorBuilder builder) {
        return builder.routes()
                .route(
                        "flash-sale-service",
                        r -> r.path("/api/v1/flash-sales/**", "/api/v1/admin/flash-sales/**")
                                .filters(RouteDefaults::filters)
                                .uri("lb://flash-sale-service"))
                .route(
                        "flash-sale-checkout",
                        r -> r.path(CHECKOUT_PATH)
                                .filters(RouteDefaults::filters)
                                .uri("lb://order-service"))
                .build();
    }
}
