package com.fashionshop.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CategoryTest extends ProductIntegrationTest {

    @Test
    void theMenuShowsActiveCategoriesInTheirOrderWhileAdminsSeeAll() throws Exception {
        String token = token();
        UUID root = created(postCategory(mapOf("name", "Nữ " + token, "sortOrder", 5)));
        UUID dresses = created(postCategory(mapOf("name", "Váy " + token, "parentId", root, "sortOrder", 2)));
        UUID tops = created(postCategory(mapOf("name", "Áo " + token, "parentId", root, "sortOrder", 1)));
        UUID hidden = created(postCategory(mapOf("name", "Ẩn " + token, "parentId", root, "sortOrder", 0)));
        putCategory(hidden, mapOf("name", "Ẩn " + token, "parentId", root, "status", "INACTIVE"))
                .andExpect(status().isOk());

        JsonNode menu = node(json(publicGet("/api/v1/categories").andExpect(status().isOk())), root);
        assertThat(ids(menu.get("children"))).containsExactly(tops, dresses);
        assertThat(menu.get("slug").asText()).isEqualTo("nu-" + token);

        JsonNode all = node(json(adminGet("/api/v1/admin/categories").andExpect(status().isOk())), root);
        assertThat(ids(all.get("children"))).containsExactly(hidden, tops, dresses);
        assertThat(all.get("children").get(0).get("status").asText()).isEqualTo("INACTIVE");
    }

    @Test
    void aSlugIsMadeFromTheVietnameseNameAndKeptUnique() throws Exception {
        String token = token();
        String slug = "dam-du-tiec-" + token;

        postCategory(mapOf("name", "Đầm Dự Tiệc " + token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value(slug))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
        postCategory(mapOf("name", "đầm dự tiệc " + token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value(slug + "-2"));
        postCategory(mapOf("name", "Khác", "slug", slug))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SLUG_ALREADY_EXISTS"));
        postCategory(mapOf("name", "!!!"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("slug"));
    }

    @Test
    void categoriesNestTwoLevelsAtMost() throws Exception {
        UUID root = created(postCategory(mapOf("name", "Gốc " + token())));
        UUID child = created(postCategory(mapOf("name", "Con " + token(), "parentId", root)));
        UUID otherRoot = created(postCategory(mapOf("name", "Gốc khác " + token())));

        postCategory(mapOf("name", "Cháu", "parentId", child))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("parentId"));
        postCategory(mapOf("name", "Mồ côi", "parentId", UUID.randomUUID()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("parentId"));
        putCategory(root, mapOf("name", "Gốc", "parentId", otherRoot, "status", "ACTIVE"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("parentId"));
        putCategory(otherRoot, mapOf("name", "Gốc khác", "parentId", otherRoot, "status", "ACTIVE"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("parentId"));
        putCategory(child, mapOf("name", "Con chuyển nhà", "parentId", otherRoot, "status", "ACTIVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parentId").value(otherRoot.toString()));
    }

    @Test
    void anUpdateNeedsAStatusAndKeepsTheSlugWhenNoneIsSent() throws Exception {
        JsonNode category =
                json(postCategory(mapOf("name", "Phụ kiện " + token())).andExpect(status().isCreated()));
        UUID id = id(category);

        putCategory(id, mapOf("name", "Phụ kiện mới"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("status"));
        putCategory(id, mapOf("name", "Phụ kiện mới", "description", "Túi, ví, thắt lưng", "status", "INACTIVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value(category.get("slug").asText()))
                .andExpect(jsonPath("$.name").value("Phụ kiện mới"))
                .andExpect(jsonPath("$.status").value("INACTIVE"));
        putCategory(UUID.randomUUID(), mapOf("name", "Không có", "status", "ACTIVE"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void invalidFieldsAreReportedTogether() throws Exception {
        postCategory(mapOf("name", " ", "slug", "Áo Thun"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[*].field").value(containsInAnyOrder("name", "slug")));
    }

    @Test
    void onlyAdminsManageCategories() throws Exception {
        mvc.perform(get("/api/v1/admin/categories")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/categories").header(AUTHORIZATION, customer()))
                .andExpect(status().isForbidden());
        mvc.perform(withJson(post("/api/v1/admin/categories"), mapOf("name", "Lén lút"))
                        .header(AUTHORIZATION, customer()))
                .andExpect(status().isForbidden());
    }

    private static JsonNode node(JsonNode tree, UUID id) {
        for (JsonNode root : tree) {
            if (id(root).equals(id)) {
                return root;
            }
        }
        throw new AssertionError("Category " + id + " is not a root of the tree");
    }

    private static List<UUID> ids(JsonNode nodes) {
        List<UUID> ids = new ArrayList<>();
        nodes.forEach(node -> ids.add(id(node)));
        return ids;
    }
}
