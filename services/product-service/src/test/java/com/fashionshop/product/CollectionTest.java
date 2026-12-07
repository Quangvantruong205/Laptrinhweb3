package com.fashionshop.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CollectionTest extends ProductIntegrationTest {

    @Test
    void aCollectionShowsItsProductsOnSaleInItsOwnOrder() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct a =
                product(category, "A " + token()).variant("Đen", "S", 100000).active();
        CreatedProduct b =
                product(category, "B " + token()).variant("Đen", "S", 100000).active();
        CreatedProduct c =
                product(category, "C " + token()).variant("Đen", "S", 100000).active();
        CreatedProduct draft =
                product(category, "Nháp " + token()).variant("Đen", "S", 100000).draft();
        String token = token();
        String slug = "thu-dong-" + token;

        UUID id = id(json(postCollection(mapOf(
                        "name", "Thu Đông " + token,
                        "description", "Lookbook mùa lạnh",
                        "coverImageUrl", "https://img.test/cover.jpg"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value(slug))
                .andExpect(jsonPath("$.type").value("MANUAL"))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.productIds").isEmpty())));
        putCollectionProducts(id, List.of(c.id(), draft.id(), a.id(), b.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.productIds")
                        .value(contains(
                                c.id().toString(), draft.id().toString(), a.id().toString(), b.id().toString())));

        publicGet("/api/v1/collections/" + slug)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.name").value("Thu Đông " + token))
                .andExpect(jsonPath("$.coverImageUrl").value("https://img.test/cover.jpg"))
                .andExpect(jsonPath("$.products.totalElements").value(3))
                .andExpect(jsonPath("$.products.items[*].slug").value(contains(c.slug(), a.slug(), b.slug())));
        mvc.perform(get("/api/v1/collections/" + slug).param("size", "2").param("page", "1"))
                .andExpect(jsonPath("$.products.items[*].slug").value(contains(b.slug())));

        putCollectionProducts(id, List.of(b.id(), a.id())).andExpect(status().isOk());
        publicGet("/api/v1/collections/" + slug)
                .andExpect(jsonPath("$.products.items[*].slug").value(contains(b.slug(), a.slug())));
        adminGet("/api/v1/admin/collections/" + id)
                .andExpect(jsonPath("$.productIds").value(contains(b.id().toString(), a.id().toString())));
    }

    @Test
    void hiddenCollectionsAreOnlyVisibleToAdmins() throws Exception {
        String token = token();
        String slug = "an-" + token;
        UUID id = created(postCollection(mapOf("name", "Ẩn " + token, "active", false)));

        publicGet("/api/v1/collections/" + slug).andExpect(status().isNotFound());
        assertThat(ids(json(publicGet("/api/v1/collections")))).doesNotContain(id);
        assertThat(ids(json(adminGet("/api/v1/admin/collections")))).contains(id);
        adminGet("/api/v1/admin/collections/" + id)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        adminPut("/api/v1/admin/collections/" + id, mapOf("name", "Hiện " + token, "active", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value(slug))
                .andExpect(jsonPath("$.name").value("Hiện " + token));
        publicGet("/api/v1/collections/" + slug).andExpect(status().isOk());
    }

    @Test
    void theListFiltersByTypeInDisplayOrder() throws Exception {
        String token = token();
        UUID later = created(postCollection(mapOf("name", "Nổi bật 2 " + token, "type", "FEATURED", "sortOrder", 2)));
        UUID first = created(postCollection(mapOf("name", "Nổi bật 1 " + token, "type", "FEATURED", "sortOrder", 1)));
        UUID manual = created(postCollection(mapOf("name", "Thường " + token, "sortOrder", 1)));

        List<UUID> featured = ids(json(mvc.perform(get("/api/v1/collections").param("type", "FEATURED"))
                .andExpect(status().isOk())));
        assertThat(featured).containsSubsequence(first, later).doesNotContain(manual);
        mvc.perform(get("/api/v1/collections").param("type", "SPECIAL")).andExpect(status().isBadRequest());
    }

    @Test
    void bestSellerCollectionsMarkTheirProducts() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct product = product(category, "Bán chạy " + token())
                .variant("Đen", "S", 100000)
                .active();
        String token = token();
        UUID bestSellers = created(postCollection(mapOf("name", "Top " + token, "type", "BEST_SELLER")));
        putCollectionProducts(bestSellers, List.of(product.id())).andExpect(status().isOk());

        publicGet("/api/v1/products/" + product.slug())
                .andExpect(jsonPath("$.bestSeller").value(true));
        assertThat(card(products("category", category.slug()), product.slug())
                        .get("bestSeller")
                        .asBoolean())
                .isTrue();

        adminPut(
                        "/api/v1/admin/collections/" + bestSellers,
                        mapOf("name", "Top " + token, "type", "BEST_SELLER", "active", false))
                .andExpect(status().isOk());
        publicGet("/api/v1/products/" + product.slug())
                .andExpect(jsonPath("$.bestSeller").value(false));
    }

    @Test
    void theProductListMustNameExistingProductsOnce() throws Exception {
        CreatedProduct product = product(newCategory(null), "Một " + token()).draft();
        UUID id = created(postCollection(mapOf("name", "Kiểm tra " + token())));

        putCollectionProducts(id, List.of(product.id(), product.id()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("productIds"));
        putCollectionProducts(id, List.of(product.id(), UUID.randomUUID()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("productIds"));
        adminPut("/api/v1/admin/collections/" + id + "/products", mapOf())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("productIds"));
        putCollectionProducts(UUID.randomUUID(), List.of()).andExpect(status().isNotFound());
        postCollection(mapOf(
                        "name",
                        "Khác",
                        "slug",
                        json(adminGet("/api/v1/admin/collections/" + id))
                                .get("slug")
                                .asText()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SLUG_ALREADY_EXISTS"));
    }

    private static List<UUID> ids(JsonNode nodes) {
        List<UUID> ids = new ArrayList<>();
        nodes.forEach(node -> ids.add(id(node)));
        return ids;
    }
}
