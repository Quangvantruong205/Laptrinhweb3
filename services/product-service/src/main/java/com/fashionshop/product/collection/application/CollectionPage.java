package com.fashionshop.product.collection.application;

import com.fashionshop.platform.web.PageResponse;
import com.fashionshop.product.product.application.ProductSummary;
import com.fasterxml.jackson.annotation.JsonUnwrapped;

public record CollectionPage(@JsonUnwrapped CollectionView collection, PageResponse<ProductSummary> products) {}
