package com.fashionshop.product.config;

import com.fashionshop.product.category.application.CategoryNode;
import com.fashionshop.product.common.CatalogCache;
import com.fashionshop.product.product.application.ProductDetail;
import com.fasterxml.jackson.databind.JavaType;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.boot.autoconfigure.cache.RedisCacheManagerBuilderCustomizer;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.cache.interceptor.LoggingCacheErrorHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.BatchStrategies;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheWriter;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.Jackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;

@Configuration(proxyBeanMethods = false)
@EnableCaching
class CacheConfiguration implements CachingConfigurer {

    static final Duration PRODUCT_DETAIL_TTL = Duration.ofMinutes(10);
    static final Duration CATEGORY_TREE_TTL = Duration.ofHours(1);
    static final Duration NOT_FOUND_TTL = Duration.ofSeconds(60);

    /** Redis lỗi thì chỉ ghi log rồi đọc thẳng DB, không trả lỗi cho khách. */
    @Override
    public CacheErrorHandler errorHandler() {
        return new LoggingCacheErrorHandler();
    }

    @Bean
    RedisCacheManagerBuilderCustomizer catalogCaches(RedisConnectionFactory connectionFactory, ObjectMapper json) {
        JavaType categoryTree = json.getTypeFactory().constructCollectionType(List.class, CategoryNode.class);
        return builder -> builder
                // Xoá cả cache chi tiết bằng SCAN thay cho KEYS để không chặn Redis
                .cacheWriter(RedisCacheWriter.nonLockingRedisCacheWriter(connectionFactory, BatchStrategies.scan(500)))
                .disableCreateOnMissingCache()
                .withCacheConfiguration(
                        CatalogCache.PRODUCT_DETAIL,
                        cache(PRODUCT_DETAIL_TTL, new Jackson2JsonRedisSerializer<>(json, ProductDetail.class)))
                .withCacheConfiguration(
                        CatalogCache.CATEGORY,
                        cache(CATEGORY_TREE_TTL, new Jackson2JsonRedisSerializer<>(json, categoryTree)));
    }

    /** Khoá dạng {@code product:detail:{slug}}; kết quả "không tìm thấy" được lưu là null nên chỉ giữ 60 giây. */
    private static RedisCacheConfiguration cache(Duration ttl, Jackson2JsonRedisSerializer<?> serializer) {
        return RedisCacheConfiguration.defaultCacheConfig()
                .computePrefixWith(cacheName -> cacheName + ":")
                .serializeValuesWith(SerializationPair.fromSerializer(serializer))
                .entryTtl((key, value) -> value == null ? NOT_FOUND_TTL : withJitter(ttl));
    }

    /** Cộng thêm tới 10% TTL để các khoá không hết hạn cùng lúc. */
    static Duration withJitter(Duration ttl) {
        return ttl.plusSeconds(ThreadLocalRandom.current().nextLong(ttl.toSeconds() / 10 + 1));
    }
}
