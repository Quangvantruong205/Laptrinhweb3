package com.fashionshop.product.collection.application;

import com.fashionshop.product.collection.domain.CollectionDetails;
import com.fashionshop.product.collection.domain.CollectionType;
import com.fashionshop.product.collection.domain.ProductCollection;
import com.fashionshop.product.collection.infrastructure.CollectionMembership;
import com.fashionshop.product.collection.infrastructure.CollectionRepository;
import com.fashionshop.product.common.CatalogCache;
import com.fashionshop.product.common.Slugs;
import com.fashionshop.product.common.Validation;
import com.fashionshop.product.product.domain.Product;
import com.fashionshop.product.product.infrastructure.ProductRepository;
import com.fashionshop.product.search.application.ProductSearchService;
import java.time.Clock;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CollectionService {

    private static final Comparator<ProductCollection> DISPLAY_ORDER = Comparator.comparingInt(
                    ProductCollection::getSortOrder)
            .thenComparing(ProductCollection::getCreatedAt, Comparator.reverseOrder())
            .thenComparing(ProductCollection::getSlug);

    private final CollectionRepository collections;
    private final CollectionMembership memberships;
    private final ProductRepository products;
    private final ProductSearchService search;
    private final CatalogCache cache;
    private final Clock clock;

    CollectionService(
            CollectionRepository collections,
            CollectionMembership memberships,
            ProductRepository products,
            ProductSearchService search,
            CatalogCache cache,
            Clock clock) {
        this.collections = collections;
        this.memberships = memberships;
        this.products = products;
        this.search = search;
        this.cache = cache;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CollectionView> list(CollectionType type) {
        return collections.findAll().stream()
                .filter(ProductCollection::isActive)
                .filter(collection -> type == null || collection.getType() == type)
                .sorted(DISPLAY_ORDER)
                .map(CollectionView::of)
                .toList();
    }

    @Transactional(readOnly = true)
    public CollectionPage detail(String slug, int page, int size) {
        ProductCollection collection = collections
                .findBySlug(slug)
                .filter(ProductCollection::isActive)
                .orElseThrow(() -> Validation.notFound("Không tìm thấy bộ sưu tập"));
        return new CollectionPage(CollectionView.of(collection), search.inCollection(collection.getId(), page, size));
    }

    @Transactional(readOnly = true)
    public List<AdminCollectionView> adminList() {
        Map<UUID, List<UUID>> productIds = memberships.allProductIds();
        return collections.findAll().stream()
                .sorted(DISPLAY_ORDER)
                .map(collection ->
                        AdminCollectionView.of(collection, productIds.getOrDefault(collection.getId(), List.of())))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminCollectionView adminGet(UUID collectionId) {
        ProductCollection collection = require(collectionId);
        return AdminCollectionView.of(collection, memberships.productIds(collectionId));
    }

    @Transactional
    public AdminCollectionView create(CollectionDetails details, String slug) {
        ProductCollection collection = collections.saveAndFlush(ProductCollection.create(
                details, slug != null ? slug : generatedSlug(details.name()), clock.instant()));
        return AdminCollectionView.of(collection, List.of());
    }

    @Transactional
    public AdminCollectionView update(UUID collectionId, CollectionDetails details, String slug) {
        ProductCollection collection = require(collectionId);
        CollectionType previousType = collection.getType();
        collection.update(details, Objects.requireNonNullElse(slug, collection.getSlug()));
        collections.saveAndFlush(collection);
        evictBestSellerFlags(previousType, collection.getType());
        return AdminCollectionView.of(collection, memberships.productIds(collectionId));
    }

    /** Thêm được sản phẩm ở mọi trạng thái; shop chỉ hiện sản phẩm đang bán. */
    @Transactional
    public AdminCollectionView replaceProducts(UUID collectionId, List<UUID> productIds) {
        ProductCollection collection = require(collectionId);
        Set<UUID> distinct = new HashSet<>(productIds);
        if (distinct.size() != productIds.size()) {
            throw Validation.invalid("productIds", "Danh sách sản phẩm bị lặp lại");
        }
        Set<UUID> found =
                products.findAllById(distinct).stream().map(Product::getId).collect(Collectors.toSet());
        productIds.stream().filter(id -> !found.contains(id)).findFirst().ifPresent(missing -> {
            throw Validation.invalid("productIds", "Không tìm thấy sản phẩm " + missing);
        });
        memberships.replace(collectionId, productIds);
        evictBestSellerFlags(collection.getType());
        return AdminCollectionView.of(collection, productIds);
    }

    /** Cờ "bán chạy" trong chi tiết sản phẩm lấy từ bộ sưu tập BEST_SELLER. */
    private void evictBestSellerFlags(CollectionType... types) {
        if (Arrays.asList(types).contains(CollectionType.BEST_SELLER)) {
            cache.evictAllProducts();
        }
    }

    private ProductCollection require(UUID collectionId) {
        return collections.findById(collectionId).orElseThrow(() -> Validation.notFound("Không tìm thấy bộ sưu tập"));
    }

    private String generatedSlug(String name) {
        String base = Slugs.of(name, ProductCollection.SLUG_MAX_LENGTH);
        if (base.isEmpty()) {
            throw Validation.invalid("slug", "Không tạo được slug từ tên, vui lòng nhập slug");
        }
        return Slugs.available(base, ProductCollection.SLUG_MAX_LENGTH, collections::existsBySlug);
    }
}
