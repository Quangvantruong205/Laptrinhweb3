package com.fashionshop.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ProductDetailTest extends ProductIntegrationTest {

    @Test
    void theDetailOffersOnlyTheColoursAndSizesOnSale() throws Exception {
        Ref women = newCategory(null);
        Ref dresses = newCategory(women.id());
        CreatedProduct product = product(dresses, "Đầm Midi " + token())
                .attribute("material", "Lụa")
                .attribute("care", "Giặt tay")
                .variant("Đỏ", "#B22222", "L", 520000, 650000L)
                .variant("Đỏ", null, "S", 500000, null)
                .variant("Đỏ", null, "M", 500000, 500000L)
                .variant("Xanh", "#1E3A8A", "M", 510000, null)
                .variant("Vàng", "#F2C200", "XL", 530000, null)
                .image("https://img.test/chinh.jpg", null)
                .image("https://img.test/do.jpg", "Đỏ")
                .image("https://img.test/vang.jpg", "Vàng")
                .active();
        updateVariant(product.variantIds().get(4), mapOf("price", 530000, "status", "INACTIVE"))
                .andExpect(status().isOk());

        JsonNode detail = json(publicGet("/api/v1/products/" + product.slug()).andExpect(status().isOk()));

        assertThat(texts(detail.get("categoryPath"), "slug")).containsExactly(women.slug(), dresses.slug());
        assertThat(texts(detail.get("colors"), "name")).containsExactly("Đỏ", "Xanh");
        assertThat(texts(detail.get("colors"), "hex")).containsExactly("#B22222", "#1E3A8A");
        assertThat(texts(detail.get("sizes"), null)).containsExactly("S", "M", "L");
        assertThat(texts(detail.get("variants"), "color")).containsExactly("Đỏ", "Đỏ", "Đỏ", "Xanh");
        assertThat(texts(detail.get("variants"), "size")).containsExactly("S", "M", "L", "M");
        assertThat(texts(detail.get("variants"), "colorHex")).containsOnly("#B22222", "#1E3A8A");
        assertThat(detail.at("/variants/1/compareAtPrice").isNull()).isTrue();
        assertThat(detail.at("/variants/2/compareAtPrice").asLong()).isEqualTo(650000);
        assertThat(texts(detail.get("images"), "url"))
                .containsExactly("https://img.test/chinh.jpg", "https://img.test/do.jpg");
        assertThat(detail.at("/images/1/color").asText()).isEqualTo("Đỏ");
        assertThat(detail.get("minPrice").asLong()).isEqualTo(500000);
        assertThat(detail.get("maxPrice").asLong()).isEqualTo(520000);
        assertThat(detail.get("compareAtPrice").asLong()).isEqualTo(650000);
        assertThat(texts(detail.get("attributes"), "name")).containsExactly("material", "care");
        assertThat(detail.at("/attributes/0/value").asText()).isEqualTo("Lụa");
        assertThat(detail.get("newArrival").asBoolean()).isTrue();
        assertThat(detail.get("bestSeller").asBoolean()).isFalse();
    }

    @Test
    void aProductThatIsNotOnSaleIsNotFound() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct draft =
                product(category, "Nháp " + token()).variant("Đen", "S", 1000).draft();
        CreatedProduct archived = product(category, "Lưu trữ " + token())
                .variant("Đen", "S", 1000)
                .active();
        changeStatus(archived.id(), "ARCHIVED").andExpect(status().isOk());

        for (String slug : List.of("khong-co-" + token(), draft.slug(), archived.slug())) {
            publicGet("/api/v1/products/" + slug)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }
    }

    private static List<String> texts(JsonNode nodes, String field) {
        List<String> texts = new ArrayList<>();
        nodes.forEach(node ->
                texts.add(field == null ? node.asText() : node.get(field).asText()));
        return texts;
    }
}
