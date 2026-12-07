package com.fashionshop.product.variant.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class SizeOrderTest {

    @Test
    void lettersComeFirstFromSmallToLargeThenNumbersThenOthersAndTheSingleSizeLast() {
        List<String> sorted = Stream.of("ONE_SIZE", "XL", "30", "FREE", "s", "28", "XXL", "M", "4", "XS", "L")
                .sorted(SizeOrder.COMPARATOR)
                .toList();

        assertThat(sorted).containsExactly("XS", "s", "M", "L", "XL", "XXL", "4", "28", "30", "FREE", "ONE_SIZE");
    }

    @Test
    void numbersCompareByValueNotText() {
        assertThat(Stream.of("100", "9", "38").sorted(SizeOrder.COMPARATOR).toList())
                .containsExactly("9", "38", "100");
    }
}
