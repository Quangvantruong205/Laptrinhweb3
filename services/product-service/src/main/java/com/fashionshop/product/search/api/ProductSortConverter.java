package com.fashionshop.product.search.api;

import com.fashionshop.product.search.domain.ProductSort;
import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

@Component
class ProductSortConverter implements Converter<String, ProductSort> {

    @Override
    public ProductSort convert(String source) {
        return ProductSort.fromParam(source);
    }
}
