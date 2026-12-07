package com.fashionshop.product.internal.application;

import com.fashionshop.platform.error.ApiException;
import com.fashionshop.product.common.ProductErrorCode;
import com.fashionshop.product.image.domain.ProductImage;
import com.fashionshop.product.image.domain.ProductPictures;
import com.fashionshop.product.image.infrastructure.ImageRepository;
import com.fashionshop.product.product.domain.Product;
import com.fashionshop.product.product.domain.ProductStatus;
import com.fashionshop.product.product.infrastructure.ProductRepository;
import com.fashionshop.product.variant.domain.ProductVariant;
import com.fashionshop.product.variant.domain.VariantStatus;
import com.fashionshop.product.variant.infrastructure.VariantRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VariantSnapshots {

    private final VariantRepository variants;
    private final ProductRepository products;
    private final ImageRepository images;

    VariantSnapshots(VariantRepository variants, ProductRepository products, ImageRepository images) {
        this.variants = variants;
        this.products = products;
        this.images = images;
    }

    /**
     * Mỗi id một kết quả, theo thứ tự gửi lên. Id không tồn tại là lỗi của bên gọi (422 INVALID_VARIANT kèm danh sách
     * id); biến thể còn bán được hay không do bên gọi tự quyết dựa vào {@code purchasable}.
     */
    @Transactional(readOnly = true)
    public List<VariantSnapshot> of(List<UUID> requested) {
        List<UUID> ids = requested.stream().distinct().toList();
        Map<UUID, ProductVariant> byId = variants.findAllById(ids).stream()
                .collect(Collectors.toMap(ProductVariant::getId, Function.identity()));
        List<UUID> missing = ids.stream().filter(id -> !byId.containsKey(id)).toList();
        if (!missing.isEmpty()) {
            throw new ApiException(ProductErrorCode.INVALID_VARIANT, "Biến thể không tồn tại: " + missing)
                    .with("variantIds", missing);
        }

        Set<UUID> productIds =
                byId.values().stream().map(ProductVariant::getProductId).collect(Collectors.toSet());
        Map<UUID, Product> productsById = products.findAllById(productIds).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        Map<UUID, List<ProductVariant>> variantsByProduct = variants.findByProductIdIn(productIds).stream()
                .collect(Collectors.groupingBy(ProductVariant::getProductId));
        Map<UUID, List<ProductImage>> imagesByProduct =
                images.findByProductIdInOrderBySortOrderAscCreatedAtAsc(productIds).stream()
                        .collect(Collectors.groupingBy(ProductImage::getProductId));

        return ids.stream()
                .map(id -> {
                    ProductVariant variant = byId.get(id);
                    Product product = productsById.get(variant.getProductId());
                    ProductPictures pictures = new ProductPictures(
                            imagesByProduct.getOrDefault(product.getId(), List.of()),
                            variantsByProduct.getOrDefault(product.getId(), List.of()));
                    return new VariantSnapshot(
                            variant.getId(),
                            product.getId(),
                            product.getSlug(),
                            product.getName(),
                            variant.getSku(),
                            variant.getColorName(),
                            variant.getColorHex(),
                            variant.getSizeLabel(),
                            variant.getPrice(),
                            variant.getCompareAtPrice(),
                            Objects.requireNonNullElse(pictures.forColor(variant.getColorName()), pictures.thumbnail()),
                            variant.getStatus(),
                            product.getStatus(),
                            product.isActive() && variant.isActive());
                })
                .toList();
    }

    /**
     * {@code price} là giá niêm yết, đơn hàng lưu vào {@code list_price}; {@code purchasable}: sản phẩm và biến thể
     * đều ACTIVE.
     */
    public record VariantSnapshot(
            UUID variantId,
            UUID productId,
            String productSlug,
            String productName,
            String sku,
            String color,
            String colorHex,
            String size,
            long price,
            Long compareAtPrice,
            String imageUrl,
            VariantStatus variantStatus,
            ProductStatus productStatus,
            boolean purchasable) {}
}
