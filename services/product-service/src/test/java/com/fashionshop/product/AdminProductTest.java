package com.fashionshop.product;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AdminProductTest extends ProductIntegrationTest {

    @Test
    void aNewProductIsAHiddenDraftWithASlugFromItsName() throws Exception {
        Ref category = newCategory(null);
        String token = token();
        String name = "Áo Sơ Mi Linen " + token;

        JsonNode product = json(adminPost(
                        "/api/v1/admin/products",
                        mapOf(
                                "categoryId",
                                category.id(),
                                "name",
                                name,
                                "description",
                                "Linen thoáng mát",
                                "status",
                                "ACTIVE",
                                "attributes",
                                List.of(
                                        mapOf("name", "material", "value", "Linen"),
                                        mapOf("name", "fit", "value", "Regular"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("ao-so-mi-linen-" + token))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.categoryId").value(category.id().toString()))
                .andExpect(jsonPath("$.attributes[*].name").value(contains("material", "fit"))));

        publicGet("/api/v1/products/" + product.get("slug").asText()).andExpect(status().isNotFound());
        adminPost("/api/v1/admin/products", mapOf("categoryId", category.id(), "name", name))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("ao-so-mi-linen-" + token + "-2"));
    }

    @Test
    void invalidProductsAreRejected() throws Exception {
        adminPost("/api/v1/admin/products", mapOf("name", " ", "slug", "Áo Thun"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[*].field").value(containsInAnyOrder("categoryId", "name", "slug")));
        adminPost("/api/v1/admin/products", mapOf("categoryId", UUID.randomUUID(), "name", "Mồ côi"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("categoryId"));
        adminPost(
                        "/api/v1/admin/products",
                        mapOf(
                                "categoryId", newCategory(null).id(),
                                "name", "Thuộc tính sai",
                                "attributes", List.of(mapOf("name", "Chất liệu", "value", "Cotton"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        adminGet("/api/v1/admin/products/" + UUID.randomUUID()).andExpect(status().isNotFound());
    }

    @Test
    void goingOnSaleNeedsAnActiveVariant() throws Exception {
        CreatedProduct product =
                product(newCategory(null), "Quần Jean " + token()).draft();

        changeStatus(product.id(), "ACTIVE")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NO_ACTIVE_VARIANT"));

        UUID variant = created(addVariant(
                product.id(), mapOf("sku", "QJ-" + token(), "color", "Xanh", "size", "30", "price", 450000)));
        changeStatus(product.id(), "ACTIVE")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
        publicGet("/api/v1/products/" + product.slug()).andExpect(status().isOk());

        updateVariant(variant, mapOf("price", 450000, "status", "INACTIVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INACTIVE"));
        publicGet("/api/v1/products/" + product.slug()).andExpect(status().isNotFound());
    }

    @Test
    void theStatusFollowsTheLifecycleAndArchivingIsFinal() throws Exception {
        CreatedProduct product = product(newCategory(null), "Đầm Suông " + token())
                .variant("Đen", "M", 500000)
                .active();

        changeStatus(product.id(), "DRAFT")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATE_TRANSITION"));
        changeStatus(product.id(), "INACTIVE").andExpect(status().isOk());
        publicGet("/api/v1/products/" + product.slug()).andExpect(status().isNotFound());
        changeStatus(product.id(), "ACTIVE").andExpect(status().isOk());
        changeStatus(product.id(), "ARCHIVED").andExpect(status().isOk());

        changeStatus(product.id(), "ACTIVE")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PRODUCT_ARCHIVED"));
        addVariant(product.id(), mapOf("sku", "DS-" + token(), "color", "Trắng", "size", "M", "price", 500000))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PRODUCT_ARCHIVED"));
        updateVariant(product.variantIds().get(0), mapOf("price", 1, "status", "ACTIVE"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PRODUCT_ARCHIVED"));
        addImage(product.id(), mapOf("url", "https://img.test/archived.jpg"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PRODUCT_ARCHIVED"));
        adminGet("/api/v1/admin/products/" + product.id())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARCHIVED"));
        publicGet("/api/v1/products/" + product.slug()).andExpect(status().isNotFound());
    }

    @Test
    void variantsAreNormalisedAndJoinTheColourAlreadyOnTheProduct() throws Exception {
        CreatedProduct product =
                product(newCategory(null), "Áo Thun " + token()).draft();
        String sku = "at-" + token() + "-w-s";

        addVariant(
                        product.id(),
                        mapOf("sku", sku, "color", " Trắng ", "colorHex", "#ffffff", "size", "s", "price", 199000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sku").value(sku.toUpperCase(Locale.ROOT)))
                .andExpect(jsonPath("$.color").value("Trắng"))
                .andExpect(jsonPath("$.colorHex").value("#FFFFFF"))
                .andExpect(jsonPath("$.size").value("S"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
        addVariant(product.id(), mapOf("sku", "AT-" + token(), "color", "trắng", "size", "m", "price", 199000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.color").value("Trắng"))
                .andExpect(jsonPath("$.colorHex").value("#FFFFFF"))
                .andExpect(jsonPath("$.size").value("M"));
        addVariant(product.id(), mapOf("sku", "AT-" + token(), "price", 99000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.color").value("DEFAULT"))
                .andExpect(jsonPath("$.size").value("ONE_SIZE"));
    }

    @Test
    void skusAndColourSizePairsAreUnique() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct product = product(category, "Áo Khoác " + token()).draft();
        String sku = "AK-" + token().toUpperCase(Locale.ROOT);

        addVariant(product.id(), mapOf("sku", sku, "color", "Be", "size", "L", "price", 700000))
                .andExpect(status().isCreated());
        addVariant(product.id(), mapOf("sku", sku.toLowerCase(Locale.ROOT), "color", "Nâu", "size", "L", "price", 1))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SKU_ALREADY_EXISTS"));
        addVariant(product.id(), mapOf("sku", "AK-" + token(), "color", "be", "size", "l", "price", 700000))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("VARIANT_ALREADY_EXISTS"));

        CreatedProduct other = product(category, "Áo Khoác Khác " + token()).draft();
        addVariant(other.id(), mapOf("sku", sku, "price", 700000))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SKU_ALREADY_EXISTS"));
    }

    @Test
    void variantPricesAreValidated() throws Exception {
        CreatedProduct product = product(newCategory(null), "Chân Váy " + token())
                .variant("Đen", "S", 300000)
                .draft();
        UUID variant = product.variantIds().get(0);

        addVariant(product.id(), mapOf("sku", "CV-" + token(), "price", 300000, "compareAtPrice", 250000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("compareAtPrice"));
        addVariant(product.id(), mapOf("sku", "mã sai", "price", 0, "colorHex", "đỏ"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[*].field").value(containsInAnyOrder("sku", "price", "colorHex")));

        updateVariant(variant, mapOf("price", 300000, "compareAtPrice", 200000, "status", "ACTIVE"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("compareAtPrice"));
        updateVariant(variant, mapOf("price", 300000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("status"));
        updateVariant(variant, mapOf("price", 250000, "compareAtPrice", 300000, "sortOrder", 3, "status", "ACTIVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(250000))
                .andExpect(jsonPath("$.compareAtPrice").value(300000))
                .andExpect(jsonPath("$.sortOrder").value(3))
                .andExpect(jsonPath("$.color").value("Đen"));
        updateVariant(UUID.randomUUID(), mapOf("price", 1, "status", "ACTIVE")).andExpect(status().isNotFound());
    }

    @Test
    void anUpdateReplacesAttributesOnlyWhenTheyAreSent() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct product = product(category, "Áo Polo " + token())
                .attribute("material", "Cotton")
                .attribute("fit", "Slim")
                .draft();
        CreatedProduct other = product(category, "Áo Polo Khác " + token()).draft();
        String path = "/api/v1/admin/products/" + product.id();

        adminPut(path, mapOf("categoryId", category.id(), "name", "Áo Polo Mới"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Áo Polo Mới"))
                .andExpect(jsonPath("$.slug").value(product.slug()))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.attributes[*].name").value(contains("material", "fit")));
        adminPut(
                        path,
                        mapOf(
                                "categoryId", category.id(),
                                "name", "Áo Polo Mới",
                                "attributes", List.of(mapOf("name", "origin", "value", "Việt Nam"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attributes[*].name").value(contains("origin")));
        adminPut(
                        path,
                        mapOf(
                                "categoryId", category.id(),
                                "name", "Áo Polo Mới",
                                "attributes",
                                        List.of(
                                                mapOf("name", "care", "value", "Giặt tay"),
                                                mapOf("name", "care", "value", "Giặt máy"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("attributes"));
        adminPut(path, mapOf("categoryId", category.id(), "name", "Áo Polo Mới", "slug", other.slug()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SLUG_ALREADY_EXISTS"));
        adminGet(path).andExpect(jsonPath("$.attributes[*].name").value(contains("origin")));
    }

    @Test
    void picturesBelongToAColourAndGoLastByDefault() throws Exception {
        CreatedProduct product = product(newCategory(null), "Túi Xách " + token())
                .variant("Đen", "M", 100000)
                .draft();

        JsonNode first = json(addImage(product.id(), mapOf("url", "https://img.test/1.jpg"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sortOrder").value(0))
                .andExpect(jsonPath("$.color").doesNotExist()));
        JsonNode second = json(addImage(product.id(), mapOf("url", "https://img.test/2.jpg", "color", "đen"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sortOrder").value(1))
                .andExpect(jsonPath("$.color").value("Đen"))
                .andExpect(jsonPath("$.variantId")
                        .value(product.variantIds().get(0).toString())));
        addImage(product.id(), mapOf("url", "https://img.test/3.jpg", "color", "Hồng"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("color"));
        addImage(product.id(), mapOf("url", "ftp://img.test/3.jpg"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("url"));

        adminDelete("/api/v1/admin/images/" + id(first)).andExpect(status().isNoContent());
        adminGet("/api/v1/admin/products/" + product.id())
                .andExpect(jsonPath("$.images[*].id").value(contains(id(second).toString())));
        adminDelete("/api/v1/admin/images/" + id(first)).andExpect(status().isNotFound());
    }

    @Test
    void theAdminListFindsProductsByNameSkuStatusAndCategory() throws Exception {
        Ref category = newCategory(null);
        String token = token();
        CreatedProduct draft =
                product(category, "Nháp " + token).variant("Đen", "S", 150000).draft();
        CreatedProduct onSale = product(category, "Đang bán " + token)
                .variant("Đen", "S", 250000)
                .variant("Trắng", "S", 200000)
                .image("https://img.test/dang-ban.jpg", null)
                .active();
        String list = "/api/v1/admin/products?categoryId=" + category.id();

        adminGet(list)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.items[*].id")
                        .value(contains(onSale.id().toString(), draft.id().toString())));
        adminGet(list + "&status=ACTIVE")
                .andExpect(jsonPath("$.items[*].id").value(contains(onSale.id().toString())))
                .andExpect(jsonPath("$.items[0].variantCount").value(2))
                .andExpect(jsonPath("$.items[0].activeVariantCount").value(2))
                .andExpect(jsonPath("$.items[0].minPrice").value(200000))
                .andExpect(jsonPath("$.items[0].thumbnailUrl").value("https://img.test/dang-ban.jpg"));
        adminGet(list + "&size=1&page=1")
                .andExpect(jsonPath("$.items[*].id").value(contains(draft.id().toString())));

        String sku = json(adminGet("/api/v1/admin/products/" + draft.id()))
                .at("/variants/0/sku")
                .asText();
        adminGet("/api/v1/admin/products?keyword=" + sku.toLowerCase(Locale.ROOT))
                .andExpect(jsonPath("$.items[*].id").value(contains(draft.id().toString())));
        adminGet("/api/v1/admin/products?keyword=nhap " + token)
                .andExpect(jsonPath("$.items[*].id").value(contains(draft.id().toString())));
        adminGet("/api/v1/admin/products?status=DRAFT&size=100")
                .andExpect(
                        jsonPath("$.items[*].id").value(not(hasItem(onSale.id().toString()))));
        adminGet("/api/v1/admin/products?size=101").andExpect(status().isBadRequest());
    }

    @Test
    void customersCannotManageProducts() throws Exception {
        String customer = customer();
        mvc.perform(get("/api/v1/admin/products")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/products").header(AUTHORIZATION, customer))
                .andExpect(status().isForbidden());
        mvc.perform(withJson(post("/api/v1/admin/products"), mapOf("name", "Lén lút"))
                        .header(AUTHORIZATION, customer))
                .andExpect(status().isForbidden());
        mvc.perform(withJson(put("/api/v1/admin/variants/" + UUID.randomUUID()), mapOf("price", 1))
                        .header(AUTHORIZATION, customer))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/v1/admin/images/" + UUID.randomUUID()).header(AUTHORIZATION, customer))
                .andExpect(status().isForbidden());
    }
}
