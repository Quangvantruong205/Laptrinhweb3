package com.fashionshop.product;

import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.MutableClock;
import com.fashionshop.platform.test.MySqlContainerConfiguration;
import com.fashionshop.platform.test.RedisContainerConfiguration;
import com.fashionshop.platform.test.TestJwts;
import com.fashionshop.platform.test.TestSecurity;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Các lớp con dùng chung context và database. Mỗi test tạo danh mục với slug riêng và lọc theo danh mục đó, nên
 * dữ liệu của test khác không lẫn vào kết quả.
 */
@SpringBootTest(
        properties = {
            "SERVICE_TOKEN_SECRET_ORDER=" + TestSecurity.SERVICE_SECRET,
            "SERVICE_TOKEN_SECRET_FLASHSALE=" + TestSecurity.SERVICE_SECRET,
            "SERVICE_TOKEN_SECRET_INVENTORY=" + TestSecurity.SERVICE_SECRET
        })
@AutoConfigureMockMvc
@Import({MySqlContainerConfiguration.class, RedisContainerConfiguration.class, MutableClock.Configuration.class})
abstract class ProductIntegrationTest {

    private static final AtomicInteger SEQUENCE = new AtomicInteger();

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    MutableClock clock;

    @AfterEach
    void resetClock() {
        clock.reset();
    }

    static String token() {
        return "t" + SEQUENCE.incrementAndGet() + UUID.randomUUID().toString().substring(0, 6);
    }

    static String admin() {
        return "Bearer " + TestJwts.admin(UUID.randomUUID());
    }

    static String customer() {
        return "Bearer " + TestJwts.user(UUID.randomUUID());
    }

    /** Map.of không nhận null; request cần gửi null thì dùng hàm này. */
    static Map<String, Object> mapOf(Object... keysAndValues) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < keysAndValues.length; i += 2) {
            map.put((String) keysAndValues[i], keysAndValues[i + 1]);
        }
        return map;
    }

    ResultActions publicGet(String path) throws Exception {
        return mvc.perform(get(path));
    }

    ResultActions products(String... params) throws Exception {
        MockHttpServletRequestBuilder request = get("/api/v1/products");
        for (int i = 0; i < params.length; i += 2) {
            request.param(params[i], params[i + 1]);
        }
        return mvc.perform(request);
    }

    List<String> slugs(ResultActions result) throws Exception {
        List<String> slugs = new ArrayList<>();
        json(result.andExpect(status().isOk()))
                .get("items")
                .forEach(item -> slugs.add(item.get("slug").asText()));
        return slugs;
    }

    JsonNode card(ResultActions result, String slug) throws Exception {
        for (JsonNode item : json(result.andExpect(status().isOk())).get("items")) {
            if (item.get("slug").asText().equals(slug)) {
                return item;
            }
        }
        throw new AssertionError("No card for " + slug);
    }

    ResultActions adminGet(String path) throws Exception {
        return mvc.perform(get(path).header(AUTHORIZATION, admin()));
    }

    ResultActions adminPost(String path, Object body) throws Exception {
        return mvc.perform(withJson(post(path), body).header(AUTHORIZATION, admin()));
    }

    ResultActions adminPut(String path, Object body) throws Exception {
        return mvc.perform(withJson(put(path), body).header(AUTHORIZATION, admin()));
    }

    ResultActions adminDelete(String path) throws Exception {
        return mvc.perform(delete(path).header(AUTHORIZATION, admin()));
    }

    MockHttpServletRequestBuilder withJson(MockHttpServletRequestBuilder request, Object body) throws Exception {
        return request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
    }

    JsonNode json(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    static UUID id(JsonNode node) {
        return UUID.fromString(node.get("id").asText());
    }

    UUID created(ResultActions result) throws Exception {
        return id(json(result.andExpect(status().isCreated())));
    }

    ResultActions postCategory(Map<String, Object> body) throws Exception {
        return adminPost("/api/v1/admin/categories", body);
    }

    ResultActions putCategory(UUID categoryId, Map<String, Object> body) throws Exception {
        return adminPut("/api/v1/admin/categories/" + categoryId, body);
    }

    Ref newCategory(UUID parentId) throws Exception {
        String slug = "danh-muc-" + token();
        return new Ref(
                created(postCategory(mapOf("name", "Danh mục " + slug, "slug", slug, "parentId", parentId))), slug);
    }

    ResultActions addVariant(UUID productId, Map<String, Object> body) throws Exception {
        return adminPost("/api/v1/admin/products/" + productId + "/variants", body);
    }

    ResultActions addImage(UUID productId, Map<String, Object> body) throws Exception {
        return adminPost("/api/v1/admin/products/" + productId + "/images", body);
    }

    ResultActions updateVariant(UUID variantId, Map<String, Object> body) throws Exception {
        return adminPut("/api/v1/admin/variants/" + variantId, body);
    }

    ResultActions changeStatus(UUID productId, String status) throws Exception {
        JsonNode current = json(adminGet("/api/v1/admin/products/" + productId).andExpect(status().isOk()));
        return adminPut(
                "/api/v1/admin/products/" + productId,
                mapOf(
                        "categoryId",
                        current.get("categoryId").asText(),
                        "name",
                        current.get("name").asText(),
                        "description",
                        current.get("description").isNull()
                                ? null
                                : current.get("description").asText(),
                        "status",
                        status));
    }

    ResultActions postCollection(Map<String, Object> body) throws Exception {
        return adminPost("/api/v1/admin/collections", body);
    }

    ResultActions putCollectionProducts(UUID collectionId, List<UUID> productIds) throws Exception {
        return adminPut("/api/v1/admin/collections/" + collectionId + "/products", mapOf("productIds", productIds));
    }

    ProductDraft product(Ref category, String name) {
        return new ProductDraft(category.id(), name);
    }

    record Ref(UUID id, String slug) {}

    record CreatedProduct(UUID id, String slug, List<UUID> variantIds) {}

    final class ProductDraft {

        private final UUID categoryId;
        private final String name;
        private final List<Map<String, Object>> attributes = new ArrayList<>();
        private final List<Map<String, Object>> variants = new ArrayList<>();
        private final List<Map<String, Object>> images = new ArrayList<>();

        private ProductDraft(UUID categoryId, String name) {
            this.categoryId = categoryId;
            this.name = name;
        }

        ProductDraft attribute(String attributeName, String value) {
            attributes.add(mapOf("name", attributeName, "value", value));
            return this;
        }

        ProductDraft variant(String color, String size, long price) {
            return variant(color, null, size, price, null);
        }

        ProductDraft variant(String color, String size, long price, Long compareAtPrice) {
            return variant(color, null, size, price, compareAtPrice);
        }

        ProductDraft variant(String color, String colorHex, String size, long price, Long compareAtPrice) {
            variants.add(mapOf(
                    "sku", "SKU-" + token(),
                    "color", color,
                    "colorHex", colorHex,
                    "size", size,
                    "price", price,
                    "compareAtPrice", compareAtPrice));
            return this;
        }

        ProductDraft image(String url, String color) {
            images.add(mapOf("url", url, "color", color));
            return this;
        }

        CreatedProduct draft() throws Exception {
            JsonNode product = json(adminPost(
                            "/api/v1/admin/products",
                            mapOf("categoryId", categoryId, "name", name, "attributes", attributes))
                    .andExpect(status().isCreated()));
            UUID productId = id(product);
            List<UUID> variantIds = new ArrayList<>();
            for (Map<String, Object> variant : variants) {
                variantIds.add(created(addVariant(productId, variant)));
            }
            for (Map<String, Object> image : images) {
                addImage(productId, image).andExpect(status().isCreated());
            }
            return new CreatedProduct(productId, product.get("slug").asText(), variantIds);
        }

        CreatedProduct active() throws Exception {
            CreatedProduct product = draft();
            changeStatus(product.id(), "ACTIVE").andExpect(status().isOk());
            return product;
        }
    }
}
