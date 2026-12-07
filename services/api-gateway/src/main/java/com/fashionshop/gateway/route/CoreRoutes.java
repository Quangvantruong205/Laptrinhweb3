package com.fashionshop.gateway.route;

import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Không bao giờ route /internal/**. */
@Configuration(proxyBeanMethods = false)
class CoreRoutes {

    @Bean
    RouteLocator coreRouteLocator(RouteLocatorBuilder builder) {
        return builder.routes()
                .route(
                        "auth-service",
                        r -> r.path("/api/v1/auth/**", "/api/v1/users/**", "/api/v1/admin/users/**")
                                .filters(RouteDefaults::filters)
                                .uri("lb://auth-service"))
                .route(
                        "product-service",
                        r -> r.path(
                                        "/api/v1/categories/**",
                                        "/api/v1/collections/**",
                                        "/api/v1/products/**",
                                        "/api/v1/admin/products/**",
                                        "/api/v1/admin/variants/**",
                                        "/api/v1/admin/images/**",
                                        "/api/v1/admin/categories/**",
                                        "/api/v1/admin/collections/**")
                                .filters(RouteDefaults::filters)
                                .uri("lb://product-service"))
                .route(
                        "inventory-service",
                        r -> r.path("/api/v1/inventory/**", "/api/v1/admin/inventory/**")
                                .filters(RouteDefaults::filters)
                                .uri("lb://inventory-service"))
                .route(
                        "order-service",
                        r -> r.path(
                                        "/api/v1/cart/**",
                                        "/api/v1/addresses/**",
                                        "/api/v1/wishlist/**",
                                        "/api/v1/orders/**",
                                        "/api/v1/payments/**",
                                        "/api/v1/mock-gateway/**",
                                        "/api/v1/admin/orders/**",
                                        "/api/v1/admin/shipments/**",
                                        "/api/v1/admin/refunds/**",
                                        "/api/v1/admin/return-requests/**")
                                .and()
                                .not(p -> p.path(FlashSaleRoutes.CHECKOUT_PATH))
                                .filters(RouteDefaults::filters)
                                .uri("lb://order-service"))
                .build();
    }
}
