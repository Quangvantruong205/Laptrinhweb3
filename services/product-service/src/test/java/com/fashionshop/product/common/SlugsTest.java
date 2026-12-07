package com.fashionshop.product.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;
import org.junit.jupiter.api.Test;

class SlugsTest {

    @Test
    void vietnameseTextBecomesPlainLowerCaseWords() {
        assertThat(Slugs.of("Đầm Suông Cổ Vuông", 100)).isEqualTo("dam-suong-co-vuong");
        assertThat(Slugs.of("  Áo thun -- NỮ (form rộng)!  ", 100)).isEqualTo("ao-thun-nu-form-rong");
        assertThat(Slugs.of("Quần jean 2024 ống đứng", 100)).isEqualTo("quan-jean-2024-ong-dung");
        assertThat(Slugs.of("!!!", 100)).isEmpty();
    }

    @Test
    void aLongSlugIsCutWithoutATrailingDash() {
        assertThat(Slugs.of("Áo khoác dáng dài", 9)).isEqualTo("ao-khoac");
        assertThat(Slugs.of("Áo khoác dáng dài", 9)).matches(Slugs.PATTERN);
    }

    @Test
    void aTakenSlugGetsTheFirstFreeNumber() {
        Set<String> taken = Set.of("ao-thun", "ao-thun-2");
        assertThat(Slugs.available("ao-thun", 100, taken::contains)).isEqualTo("ao-thun-3");
        assertThat(Slugs.available("dam", 100, taken::contains)).isEqualTo("dam");
        assertThat(Slugs.available("ao-thun", 9, taken::contains)).isEqualTo("ao-thun-3");
        assertThat(Slugs.available("ao-thun", 8, taken::contains)).isEqualTo("ao-thu-2");
    }
}
