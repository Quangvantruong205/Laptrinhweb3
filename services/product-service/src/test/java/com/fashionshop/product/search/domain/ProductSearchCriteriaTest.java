package com.fashionshop.product.search.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

class ProductSearchCriteriaTest {

    @Test
    void theKeywordSplitsIntoDistinctWordsAndBlankFiltersAreDropped() {
        ProductSearchCriteria criteria = ProductSearchCriteria.of(
                "  áo   thun áo ",
                " ",
                Arrays.asList(" Đen ", "", null, "Đen"),
                List.of("m", " L "),
                null,
                null,
                false,
                null);

        assertThat(criteria.keywordWords()).containsExactly("áo", "thun");
        assertThat(criteria.category()).isNull();
        assertThat(criteria.colors()).containsExactly("Đen");
        assertThat(criteria.sizes()).containsExactly("M", "L");
        assertThat(criteria.sort()).isEqualTo(ProductSort.NEWEST);
    }

    @Test
    void atMostTenWordsAreSearched() {
        ProductSearchCriteria criteria =
                ProductSearchCriteria.of("a b c d e f g h i j k l", null, null, null, null, null, false, null);

        assertThat(criteria.keywordWords()).hasSize(ProductSearchCriteria.MAX_KEYWORD_WORDS);
    }

    @Test
    void sortValuesIgnoreCase() {
        assertThat(ProductSort.fromParam(" Price-Asc ")).isEqualTo(ProductSort.PRICE_ASC);
        assertThatThrownBy(() -> ProductSort.fromParam("popular")).isInstanceOf(IllegalArgumentException.class);
    }
}
