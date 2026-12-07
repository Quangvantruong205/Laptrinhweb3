package com.fashionshop.product.search.application;

import com.fashionshop.platform.web.PageResponse;
import com.fashionshop.product.common.Validation;
import com.fashionshop.product.product.application.ProductCatalog;
import com.fashionshop.product.product.application.ProductSummary;
import com.fashionshop.product.search.domain.ProductSearchCriteria;
import com.fashionshop.product.search.infrastructure.ProductSearchRepository;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductSearchService {

    private final ProductSearchRepository search;
    private final ProductCatalog catalog;

    ProductSearchService(ProductSearchRepository search, ProductCatalog catalog) {
        this.search = search;
        this.catalog = catalog;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductSummary> search(ProductSearchCriteria criteria, int page, int size) {
        if (criteria.minPrice() != null && criteria.maxPrice() != null && criteria.minPrice() > criteria.maxPrice()) {
            throw Validation.invalid("minPrice", "Giá từ phải nhỏ hơn hoặc bằng giá đến");
        }
        Page<UUID> ids = search.search(criteria, PageRequest.of(page, size));
        return new PageResponse<>(catalog.summaries(ids.getContent()), page, size, ids.getTotalElements());
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductSummary> inCollection(UUID collectionId, int page, int size) {
        Page<UUID> ids = search.inCollection(collectionId, PageRequest.of(page, size));
        return new PageResponse<>(catalog.summaries(ids.getContent()), page, size, ids.getTotalElements());
    }
}
