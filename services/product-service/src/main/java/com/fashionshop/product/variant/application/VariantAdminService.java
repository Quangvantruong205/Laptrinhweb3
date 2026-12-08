package com.fashionshop.product.variant.application;

import com.fashionshop.product.common.CatalogCache;
import com.fashionshop.product.common.Validation;
import com.fashionshop.product.product.domain.Product;
import com.fashionshop.product.product.infrastructure.ProductRepository;
import com.fashionshop.product.variant.domain.ProductVariant;
import com.fashionshop.product.variant.domain.VariantStatus;
import com.fashionshop.product.variant.infrastructure.VariantRepository;
import java.time.Clock;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VariantAdminService {

    private final ProductRepository products;
    private final VariantRepository variants;
    private final CatalogCache cache;
    private final Clock clock;

    VariantAdminService(ProductRepository products, VariantRepository variants, CatalogCache cache, Clock clock) {
        this.products = products;
        this.variants = variants;
        this.cache = cache;
        this.clock = clock;
    }

    /** Màu đã có giữ cách viết và mã màu ban đầu, nên "trắng" gộp vào "Trắng" thay vì thành màu trắng thứ hai. */
    @Transactional
    public ProductVariant add(UUID productId, NewVariant command) {
        Product product = products.require(productId);
        product.requireEditable();
        requireValidPrices(command.price(), command.compareAtPrice());
        String color = blankTo(command.color(), ProductVariant.DEFAULT_COLOR);
        Optional<ProductVariant> sameColor =
                variants.findFirstByProductIdAndColorNameOrderBySortOrderAscCreatedAtAsc(productId, color);
        String hex = normalizeHex(command.colorHex());
        ProductVariant variant = ProductVariant.create(
                productId,
                command.sku().trim().toUpperCase(Locale.ROOT),
                sameColor.map(ProductVariant::getColorName).orElse(color),
                hex != null ? hex : sameColor.map(ProductVariant::getColorHex).orElse(null),
                blankTo(command.size(), ProductVariant.ONE_SIZE).toUpperCase(Locale.ROOT),
                command.price(),
                command.compareAtPrice(),
                Objects.requireNonNullElse(command.sortOrder(), 0),
                clock.instant());
        ProductVariant saved = variants.saveAndFlush(variant);
        cache.evictProduct(product.getSlug());
        return saved;
    }

    @Transactional
    public ProductVariant update(UUID variantId, VariantChange change) {
        ProductVariant variant =
                variants.findById(variantId).orElseThrow(() -> Validation.notFound("Không tìm thấy biến thể"));
        Product product = products.require(variant.getProductId());
        product.requireEditable();
        requireValidPrices(change.price(), change.compareAtPrice());
        variant.update(
                change.price(),
                change.compareAtPrice(),
                normalizeHex(change.colorHex()),
                Objects.requireNonNullElse(change.sortOrder(), variant.getSortOrder()),
                change.status(),
                clock.instant());
        ProductVariant saved = variants.saveAndFlush(variant);
        cache.evictProduct(product.getSlug());
        return saved;
    }

    private static void requireValidPrices(long price, Long compareAtPrice) {
        if (compareAtPrice != null && compareAtPrice < price) {
            throw Validation.invalid("compareAtPrice", "Giá gốc phải lớn hơn hoặc bằng giá bán");
        }
    }

    private static String blankTo(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private static String normalizeHex(String hex) {
        return hex == null || hex.isBlank() ? null : hex.trim().toUpperCase(Locale.ROOT);
    }

    /** Để trống màu và size khi sản phẩm chỉ có một màu hoặc một size. */
    public record NewVariant(
            String sku,
            String color,
            String colorHex,
            String size,
            long price,
            Long compareAtPrice,
            Integer sortOrder) {}

    public record VariantChange(
            long price, Long compareAtPrice, String colorHex, Integer sortOrder, VariantStatus status) {}
}
