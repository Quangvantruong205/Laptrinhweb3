package com.fashionshop.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ProductSearchTest extends ProductIntegrationTest {

    @Test
    void aCategoryListsItsSubcategoriesButOnlyWhatIsOnSale() throws Exception {
        Ref women = newCategory(null);
        Ref dresses = newCategory(women.id());
        CreatedProduct top =
                product(women, "Áo " + token()).variant("Đen", "M", 100000).active();
        CreatedProduct dress =
                product(dresses, "Đầm " + token()).variant("Đỏ", "M", 300000).active();
        product(women, "Nháp " + token()).variant("Đen", "M", 100000).draft();
        CreatedProduct paused = product(women, "Tạm ngưng " + token())
                .variant("Đen", "M", 100000)
                .active();
        changeStatus(paused.id(), "INACTIVE").andExpect(status().isOk());
        CreatedProduct soldOut =
                product(women, "Hết mẫu " + token()).variant("Đen", "M", 100000).active();
        updateVariant(soldOut.variantIds().get(0), mapOf("price", 100000, "status", "OUT_OF_CATALOG"))
                .andExpect(status().isOk());

        assertThat(slugs(products("category", women.slug()))).containsExactlyInAnyOrder(top.slug(), dress.slug());
        assertThat(slugs(products("category", dresses.slug()))).containsExactly(dress.slug());

        putCategory(dresses.id(), mapOf("name", "Đầm", "parentId", women.id(), "status", "INACTIVE"))
                .andExpect(status().isOk());
        assertThat(slugs(products("category", women.slug()))).containsExactly(top.slug());
        assertThat(slugs(products("category", dresses.slug()))).isEmpty();
        products("category", "khong-co-" + token())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void theKeywordIgnoresAccentsCaseAndWordOrder() throws Exception {
        Ref category = newCategory(null);
        String token = token();
        CreatedProduct dress = product(category, "Đầm Maxi Hoa Nhí " + token)
                .variant("Kem", "S", 400000)
                .active();
        CreatedProduct shirt = product(category, "Áo Sơ Mi Trắng " + token)
                .variant("Trắng", "S", 300000)
                .active();

        for (String keyword : List.of("dam maxi", "ĐẦM", "hoa nhi", "nhí   hoa", "Maxi " + token)) {
            assertThat(slugs(products("category", category.slug(), "keyword", keyword)))
                    .as(keyword)
                    .containsExactly(dress.slug());
        }
        assertThat(slugs(products("category", category.slug(), "keyword", "ao so mi trang")))
                .containsExactly(shirt.slug());
        assertThat(slugs(products("category", category.slug(), "keyword", "maxi vest")))
                .isEmpty();
        assertThat(slugs(products("keyword", "hoa nhi " + token))).containsExactly(dress.slug());
    }

    @Test
    void wildcardsInTheKeywordAreLiteral() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct fifty = product(category, "Áo giảm 50% " + token())
                .variant("Đen", "M", 100000)
                .active();
        product(category, "Áo mã 500 " + token()).variant("Đen", "M", 100000).active();
        CreatedProduct underscore = product(category, "Áo a_b " + token())
                .variant("Đen", "M", 100000)
                .active();
        product(category, "Áo axb " + token()).variant("Đen", "M", 100000).active();

        assertThat(slugs(products("category", category.slug(), "keyword", "50%")))
                .containsExactly(fifty.slug());
        assertThat(slugs(products("category", category.slug(), "keyword", "a_b")))
                .containsExactly(underscore.slug());
        assertThat(slugs(products("category", category.slug(), "keyword", "!"))).isEmpty();
    }

    @Test
    void colourSizeAndPriceMustHoldForTheSameVariant() throws Exception {
        Ref category = newCategory(null);
        String in = category.slug();
        CreatedProduct mixed = product(category, "Áo phối " + token())
                .variant("Đen", "S", 200000)
                .variant("Trắng", "M", 400000)
                .active();
        CreatedProduct blackM = product(category, "Áo đen " + token())
                .variant("Đen", "M", 300000)
                .active();

        assertThat(slugs(products("category", in, "colors", "Đen", "sizes", "M")))
                .containsExactly(blackM.slug());
        assertThat(slugs(products("category", in, "colors", "đen")))
                .containsExactlyInAnyOrder(mixed.slug(), blackM.slug());
        assertThat(slugs(products("category", in, "sizes", "m")))
                .containsExactlyInAnyOrder(mixed.slug(), blackM.slug());
        assertThat(slugs(products("category", in, "colors", "Đen,Trắng", "sizes", "M")))
                .containsExactlyInAnyOrder(mixed.slug(), blackM.slug());
        assertThat(slugs(products("category", in, "colors", "Trắng", "maxPrice", "350000")))
                .isEmpty();
        assertThat(slugs(products("category", in, "minPrice", "350000"))).containsExactly(mixed.slug());
        assertThat(slugs(products("category", in, "minPrice", "250000", "maxPrice", "350000")))
                .containsExactly(blackM.slug());

        products("minPrice", "500000", "maxPrice", "100000")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("minPrice"));
    }

    @Test
    void onSaleKeepsProductsWithADiscountedVariant() throws Exception {
        Ref category = newCategory(null);
        CreatedProduct discounted = product(category, "Giảm giá " + token())
                .variant("Đen", "S", 150000, 200000L)
                .variant("Đen", "M", 200000)
                .active();
        product(category, "Giá gốc " + token()).variant("Đen", "S", 200000).active();
        product(category, "Bằng giá " + token())
                .variant("Đen", "S", 200000, 200000L)
                .active();

        assertThat(slugs(products("category", category.slug(), "onSale", "true")))
                .containsExactly(discounted.slug());
        assertThat(slugs(products("category", category.slug(), "onSale", "true", "sizes", "M")))
                .isEmpty();

        JsonNode card = card(products("category", category.slug(), "onSale", "true"), discounted.slug());
        assertThat(card.get("minPrice").asLong()).isEqualTo(150000);
        assertThat(card.get("maxPrice").asLong()).isEqualTo(200000);
        assertThat(card.get("compareAtPrice").asLong()).isEqualTo(200000);
    }

    @Test
    void productsSortByNewestPriceOrBestSeller() throws Exception {
        Ref category = newCategory(null);
        String in = category.slug();
        clock.advance(Duration.ofDays(-3));
        CreatedProduct oldest = product(category, "Cũ " + token())
                .variant("Đen", "S", 300000)
                .variant("Đen", "M", 100000)
                .active();
        clock.advance(Duration.ofDays(1));
        CreatedProduct middle =
                product(category, "Vừa " + token()).variant("Đen", "S", 200000).active();
        clock.advance(Duration.ofDays(1));
        CreatedProduct newest =
                product(category, "Mới " + token()).variant("Đen", "S", 250000).active();
        clock.reset();

        assertThat(slugs(products("category", in))).containsExactly(newest.slug(), middle.slug(), oldest.slug());
        assertThat(slugs(products("category", in, "sort", "price-asc")))
                .containsExactly(oldest.slug(), middle.slug(), newest.slug());
        assertThat(slugs(products("category", in, "sort", "PRICE-DESC")))
                .containsExactly(newest.slug(), middle.slug(), oldest.slug());

        UUID bestSellers = created(postCollection(mapOf("name", "Bán chạy " + token(), "type", "BEST_SELLER")));
        putCollectionProducts(bestSellers, List.of(middle.id(), oldest.id())).andExpect(status().isOk());
        assertThat(slugs(products("category", in, "sort", "best-seller")))
                .containsExactly(middle.slug(), oldest.slug(), newest.slug());
    }

    @Test
    void pagesAreStableAndReportTheTotal() throws Exception {
        Ref category = newCategory(null);
        List<String> newestFirst = new ArrayList<>();
        clock.advance(Duration.ofDays(-1));
        for (int i = 0; i < 5; i++) {
            newestFirst.add(
                    0,
                    product(category, "Mẫu " + i + " " + token())
                            .variant("Đen", "S", 100000)
                            .active()
                            .slug());
            clock.advance(Duration.ofMinutes(1));
        }
        clock.reset();

        assertThat(slugs(products("category", category.slug(), "size", "2", "page", "1")
                        .andExpect(jsonPath("$.page").value(1))
                        .andExpect(jsonPath("$.size").value(2))
                        .andExpect(jsonPath("$.totalElements").value(5))))
                .containsExactly(newestFirst.get(2), newestFirst.get(3));
        assertThat(slugs(products("category", category.slug(), "size", "2", "page", "9")
                        .andExpect(jsonPath("$.totalElements").value(5))))
                .isEmpty();
    }

    @Test
    void cardsShowPricesColoursPicturesAndBadges() throws Exception {
        Ref category = newCategory(null);
        clock.advance(Duration.ofDays(-40));
        CreatedProduct old =
                product(category, "Cũ " + token()).variant("Đen", "S", 100000).active();
        clock.reset();
        CreatedProduct fresh = product(category, "Mới " + token())
                .variant("Kem", "#F5F0E1", "M", 350000, 420000L)
                .variant("Kem", null, "S", 300000, null)
                .variant("Nâu", "#7B4B2A", "M", 360000, null)
                .image("https://img.test/main.jpg", null)
                .image("https://img.test/nau.jpg", "Nâu")
                .active();

        JsonNode card = card(products("category", category.slug()), fresh.slug());
        assertThat(card.get("minPrice").asLong()).isEqualTo(300000);
        assertThat(card.get("maxPrice").asLong()).isEqualTo(360000);
        assertThat(card.get("compareAtPrice").asLong()).isEqualTo(420000);
        assertThat(card.get("thumbnailUrl").asText()).isEqualTo("https://img.test/main.jpg");
        assertThat(card.at("/colors/0/name").asText()).isEqualTo("Kem");
        assertThat(card.at("/colors/0/hex").asText()).isEqualTo("#F5F0E1");
        assertThat(card.at("/colors/0/imageUrl").isNull()).isTrue();
        assertThat(card.at("/colors/1/name").asText()).isEqualTo("Nâu");
        assertThat(card.at("/colors/1/imageUrl").asText()).isEqualTo("https://img.test/nau.jpg");
        assertThat(card.get("newArrival").asBoolean()).isTrue();
        assertThat(card.get("bestSeller").asBoolean()).isFalse();

        JsonNode oldCard = card(products("category", category.slug()), old.slug());
        assertThat(oldCard.get("newArrival").asBoolean()).isFalse();
        assertThat(oldCard.get("compareAtPrice").isNull()).isTrue();
    }

    @Test
    void invalidParametersAreRejected() throws Exception {
        for (String[] params : List.of(
                new String[] {"size", "0"},
                new String[] {"size", "101"},
                new String[] {"page", "-1"},
                new String[] {"minPrice", "-1"},
                new String[] {"keyword", "a".repeat(101)})) {
            products(params)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                    .andExpect(jsonPath("$.errors[0].field").value(params[0]));
        }
        for (String[] params : List.of(new String[] {"sort", "popular"}, new String[] {"onSale", "maybe"})) {
            products(params)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("BAD_REQUEST"));
        }
    }
}
