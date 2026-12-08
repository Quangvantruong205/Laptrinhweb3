package com.fashionshop.product.product.application;

import com.fashionshop.product.attribute.infrastructure.AttributeRepository;
import com.fashionshop.product.category.application.CategoryService;
import com.fashionshop.product.collection.domain.CollectionType;
import com.fashionshop.product.collection.infrastructure.CollectionMembership;
import com.fashionshop.product.common.CatalogCache;
import com.fashionshop.product.config.ProductProperties;
import com.fashionshop.product.image.domain.ProductImage;
import com.fashionshop.product.image.domain.ProductPictures;
import com.fashionshop.product.image.infrastructure.ImageRepository;
import com.fashionshop.product.product.application.ProductDetail.AttributeView;
import com.fashionshop.product.product.application.ProductDetail.CategoryRef;
import com.fashionshop.product.product.application.ProductDetail.ImageView;
import com.fashionshop.product.product.application.ProductDetail.VariantView;
import com.fashionshop.product.product.application.ProductSummary.ColorOption;
import com.fashionshop.product.product.domain.Product;
import com.fashionshop.product.product.infrastructure.ProductRepository;
import com.fashionshop.product.variant.domain.ProductVariant;
import com.fashionshop.product.variant.domain.VariantOptions;
import com.fashionshop.product.variant.infrastructure.VariantRepository;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Shop chỉ hiện sản phẩm ACTIVE có ít nhất một biến thể ACTIVE. */
@Service
public class ProductCatalog {

    private final ProductRepository products;
    private final VariantRepository variants;
    private final ImageRepository images;
    private final AttributeRepository attributes;
    private final CategoryService categories;
    private final CollectionMembership memberships;
    private final ProductProperties properties;
    private final Clock clock;

    ProductCatalog(
            ProductRepository products,
            VariantRepository variants,
            ImageRepository images,
            AttributeRepository attributes,
            CategoryService categories,
            CollectionMembership memberships,
            ProductProperties properties,
            Clock clock) {
        this.products = products;
        this.variants = variants;
        this.images = images;
        this.attributes = attributes;
        this.categories = categories;
        this.memberships = memberships;
        this.properties = properties;
        this.clock = clock;
    }

    /** Giữ thứ tự của {@code ids}; sản phẩm vừa ngừng bán sau khi đọc ids thì bỏ qua. */
    @Transactional(readOnly = true)
    public List<ProductSummary> summaries(List<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<UUID, Product> byId =
                products.findAllById(ids).stream().collect(Collectors.toMap(Product::getId, Function.identity()));
        Map<UUID, List<ProductVariant>> variantsByProduct =
                variants.findByProductIdIn(ids).stream().collect(Collectors.groupingBy(ProductVariant::getProductId));
        Map<UUID, List<ProductImage>> imagesByProduct =
                images.findByProductIdInOrderBySortOrderAscCreatedAtAsc(ids).stream()
                        .collect(Collectors.groupingBy(ProductImage::getProductId));
        Set<UUID> bestSellers = memberships.shownBy(CollectionType.BEST_SELLER, ids);

        List<ProductSummary> cards = new ArrayList<>();
        for (UUID id : ids) {
            Product product = byId.get(id);
            List<ProductVariant> productVariants = variantsByProduct.getOrDefault(id, List.of());
            VariantOptions options = new VariantOptions(productVariants);
            if (product == null || !product.isActive() || options.isEmpty()) {
                continue;
            }
            ProductPictures pictures =
                    new ProductPictures(imagesByProduct.getOrDefault(id, List.of()), productVariants);
            cards.add(new ProductSummary(
                    id,
                    product.getSlug(),
                    product.getName(),
                    options.minPrice(),
                    options.maxPrice(),
                    options.compareAtPrice(),
                    pictures.thumbnail(),
                    colors(options, pictures),
                    isNewArrival(product),
                    bestSellers.contains(id)));
        }
        return cards;
    }

    /** Slug dài hơn giới hạn thì không thể tồn tại, không lưu vào cache để tránh khoá rác. */
    @Cacheable(
            cacheNames = CatalogCache.PRODUCT_DETAIL,
            key = "#slug",
            condition = "#slug.length() <= " + Product.SLUG_MAX_LENGTH)
    @Transactional(readOnly = true)
    public Optional<ProductDetail> detail(String slug) {
        Product product = products.findBySlug(slug).filter(Product::isActive).orElse(null);
        if (product == null) {
            return Optional.empty();
        }
        UUID id = product.getId();
        List<ProductVariant> productVariants = variants.findByProductId(id);
        VariantOptions options = new VariantOptions(productVariants);
        if (options.isEmpty()) {
            return Optional.empty();
        }
        ProductPictures pictures = new ProductPictures(
                images.findByProductIdInOrderBySortOrderAscCreatedAtAsc(List.of(id)), productVariants);
        List<String> colorsOnSale = options.colorNames();

        return Optional.of(new ProductDetail(
                id,
                product.getSlug(),
                product.getName(),
                product.getDescription(),
                categories.path(product.getCategoryId()).stream()
                        .map(category -> new CategoryRef(category.getId(), category.getSlug(), category.getName()))
                        .toList(),
                options.minPrice(),
                options.maxPrice(),
                options.compareAtPrice(),
                isNewArrival(product),
                memberships.shownBy(CollectionType.BEST_SELLER, List.of(id)).contains(id),
                pictures.all().stream()
                        // Không hiện ảnh của màu đã ngừng bán vì khách không chọn được màu đó
                        .filter(image ->
                                pictures.colorOf(image) == null || colorsOnSale.contains(pictures.colorOf(image)))
                        .map(image -> new ImageView(
                                image.getId(), image.getImageUrl(), image.getAltText(), pictures.colorOf(image)))
                        .toList(),
                colors(options, pictures),
                options.sizes(),
                options.active().stream()
                        .map(variant -> new VariantView(
                                variant.getId(),
                                variant.getSku(),
                                variant.getColorName(),
                                options.hexOf(variant.getColorName()),
                                variant.getSizeLabel(),
                                variant.getPrice(),
                                variant.discountedFrom()))
                        .toList(),
                attributes.findByProductIdOrderBySortOrderAsc(id).stream()
                        .map(attribute -> new AttributeView(attribute.getName(), attribute.getValue()))
                        .toList()));
    }

    private boolean isNewArrival(Product product) {
        return product.getCreatedAt().isAfter(clock.instant().minus(properties.newArrivalPeriod()));
    }

    private static List<ColorOption> colors(VariantOptions options, ProductPictures pictures) {
        return options.colorNames().stream()
                .map(color -> new ColorOption(color, options.hexOf(color), pictures.forColor(color)))
                .toList();
    }
}
