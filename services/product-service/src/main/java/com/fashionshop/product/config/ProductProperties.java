package com.fashionshop.product.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** @param newArrivalPeriod sản phẩm mang nhãn "New" trong bao lâu kể từ lúc tạo */
@ConfigurationProperties("fashion.product")
public record ProductProperties(@DefaultValue("30d") Duration newArrivalPeriod) {}
