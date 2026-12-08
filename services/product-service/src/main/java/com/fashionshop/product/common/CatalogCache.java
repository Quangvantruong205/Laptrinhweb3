package com.fashionshop.product.common;

import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Xoá cache sau khi transaction commit: xoá sớm hơn thì request đọc chen vào giữa sẽ nạp lại dữ liệu cũ. Redis lỗi chỉ
 * ghi log vì dữ liệu đã lưu xong, cache cũ tự hết hạn theo TTL.
 */
@Component
public class CatalogCache {

    public static final String PRODUCT_DETAIL = "product:detail";
    public static final String CATEGORY = "category";
    public static final String CATEGORY_TREE = "tree";

    private static final Logger log = LoggerFactory.getLogger(CatalogCache.class);

    private final CacheManager cacheManager;

    CatalogCache(CacheManager cacheManager) {
        this.cacheManager = cacheManager;
    }

    public void evictProduct(String... slugs) {
        afterCommit(() -> {
            Cache details = cache(PRODUCT_DETAIL);
            for (String slug : slugs) {
                details.evict(slug);
            }
        });
    }

    public void evictAllProducts() {
        afterCommit(() -> cache(PRODUCT_DETAIL).clear());
    }

    public void evictCategoryTree() {
        afterCommit(() -> cache(CATEGORY).evict(CATEGORY_TREE));
    }

    private Cache cache(String name) {
        return Objects.requireNonNull(cacheManager.getCache(name), name);
    }

    private static void afterCommit(Runnable eviction) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            evictSafely(eviction);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                evictSafely(eviction);
            }
        });
    }

    private static void evictSafely(Runnable eviction) {
        try {
            eviction.run();
        } catch (RuntimeException e) {
            log.warn("Không xoá được cache, dữ liệu cũ còn tới khi hết TTL", e);
        }
    }
}
