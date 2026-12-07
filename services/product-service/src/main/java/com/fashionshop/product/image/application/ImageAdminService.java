package com.fashionshop.product.image.application;

import com.fashionshop.product.common.Validation;
import com.fashionshop.product.image.domain.ProductImage;
import com.fashionshop.product.image.infrastructure.ImageRepository;
import com.fashionshop.product.product.infrastructure.ProductRepository;
import com.fashionshop.product.variant.domain.ProductVariant;
import com.fashionshop.product.variant.infrastructure.VariantRepository;
import java.time.Clock;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ImageAdminService {

    private final ProductRepository products;
    private final VariantRepository variants;
    private final ImageRepository images;
    private final Clock clock;

    ImageAdminService(ProductRepository products, VariantRepository variants, ImageRepository images, Clock clock) {
        this.products = products;
        this.variants = variants;
        this.images = images;
        this.clock = clock;
    }

    /**
     * Ảnh của màu gắn vào biến thể đầu tiên của màu đó; khoá ngoại kép đảm bảo ảnh và biến thể cùng một sản phẩm.
     * Không có {@code sortOrder} thì ảnh xếp cuối.
     */
    @Transactional
    public AddedImage add(UUID productId, NewImage command) {
        products.require(productId).requireEditable();
        ProductVariant variant = null;
        if (command.color() != null && !command.color().isBlank()) {
            variant = variants.findFirstByProductIdAndColorNameOrderBySortOrderAscCreatedAtAsc(
                            productId, command.color().trim())
                    .orElseThrow(() -> Validation.invalid("color", "Sản phẩm chưa có biến thể màu này"));
        }
        int sortOrder = command.sortOrder() != null ? command.sortOrder() : images.maxSortOrder(productId) + 1;
        ProductImage image = images.saveAndFlush(ProductImage.create(
                productId,
                variant == null ? null : variant.getId(),
                command.url(),
                command.altText(),
                sortOrder,
                clock.instant()));
        return new AddedImage(image, variant == null ? null : variant.getColorName());
    }

    @Transactional
    public void remove(UUID imageId) {
        ProductImage image = images.findById(imageId).orElseThrow(() -> Validation.notFound("Không tìm thấy ảnh"));
        products.require(image.getProductId()).requireEditable();
        images.delete(image);
    }

    public record NewImage(String url, String altText, String color, Integer sortOrder) {}

    public record AddedImage(ProductImage image, String color) {}
}
