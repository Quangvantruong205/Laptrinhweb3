package com.fashionshop.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;

class ProductCacheTest extends ProductIntegrationTest {

    @Autowired
    StringRedisTemplate redis;

    @Autowired
    JdbcClient jdbc;

    @Test
    void theSecondReadHitsTheCacheUntilAnAdminChangesThePrice() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct product = product(category, "Áo cache " + token())
                .variant("Đen", "M", 300000)
                .active();
        String key = "product:detail:" + product.slug();
        String path = "/api/v1/products/" + product.slug();

        publicGet(path)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.minPrice").value(300000));
        assertThat(redis.getExpire(key, TimeUnit.SECONDS)).isBetween(590L, 660L);

        // Sửa thẳng DB, không qua API admin: lần đọc sau vẫn ra giá cũ nghĩa là đọc từ cache
        jdbc.sql("UPDATE product_variants SET price = 1 WHERE id = :id")
                .param("id", product.variantIds().get(0).toString())
                .update();
        publicGet(path).andExpect(jsonPath("$.minPrice").value(300000));

        updateVariant(product.variantIds().get(0), mapOf("price", 250000, "status", "ACTIVE"))
                .andExpect(status().isOk());
        assertThat(redis.hasKey(key)).isFalse();
        publicGet(path).andExpect(jsonPath("$.minPrice").value(250000));
    }

    @Test
    void notFoundIsCachedBrieflyAndClearedWhenTheProductGoesOnSale() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct draft = product(category, "Sắp bán " + token())
                .variant("Trắng", "S", 200000)
                .draft();
        String path = "/api/v1/products/" + draft.slug();

        publicGet(path).andExpect(status().isNotFound());
        assertThat(redis.getExpire("product:detail:" + draft.slug(), TimeUnit.SECONDS))
                .isBetween(50L, 60L);

        changeStatus(draft.id(), "ACTIVE").andExpect(status().isOk());
        publicGet(path).andExpect(status().isOk());
    }

    @Test
    void changingTheSlugClearsBothTheOldAndTheNewAddress() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct product = product(category, "Đổi slug " + token())
                .variant("Xám", "L", 150000)
                .active();
        String newSlug = "slug-moi-" + token();
        publicGet("/api/v1/products/" + product.slug()).andExpect(status().isOk());
        publicGet("/api/v1/products/" + newSlug).andExpect(status().isNotFound());

        adminPut(
                        "/api/v1/admin/products/" + product.id(),
                        mapOf("categoryId", category.id(), "name", "Đổi slug", "slug", newSlug))
                .andExpect(status().isOk());

        publicGet("/api/v1/products/" + product.slug()).andExpect(status().isNotFound());
        publicGet("/api/v1/products/" + newSlug).andExpect(status().isOk());
    }

    @Test
    void renamingACategoryRefreshesTheCachedTreeAndProductPath() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct product = product(category, "Theo danh mục " + token())
                .variant("Be", "M", 180000)
                .active();
        String path = "/api/v1/products/" + product.slug();
        publicGet(path).andExpect(jsonPath("$.categoryPath[0].name").value("Danh mục " + category.slug()));
        publicGet("/api/v1/categories").andExpect(status().isOk());
        assertThat(redis.getExpire("category:tree", TimeUnit.SECONDS)).isBetween(3590L, 3960L);

        putCategory(
                        category.id(),
                        mapOf("name", "Tên mới " + category.slug(), "slug", category.slug(), "status", "ACTIVE"))
                .andExpect(status().isOk());

        assertThat(redis.hasKey("category:tree")).isFalse();
        publicGet(path).andExpect(jsonPath("$.categoryPath[0].name").value("Tên mới " + category.slug()));
    }
}
