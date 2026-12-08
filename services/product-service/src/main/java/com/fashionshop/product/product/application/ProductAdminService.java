package com.fashionshop.product.product.application;

import com.fashionshop.platform.web.PageResponse;
import com.fashionshop.product.attribute.domain.ProductAttribute;
import com.fashionshop.product.attribute.infrastructure.AttributeRepository;
import com.fashionshop.product.category.infrastructure.CategoryRepository;
import com.fashionshop.product.common.CatalogCache;
import com.fashionshop.product.common.Slugs;
import com.fashionshop.product.common.Validation;
import com.fashionshop.product.image.domain.ProductImage;
import com.fashionshop.product.image.domain.ProductPictures;
import com.fashionshop.product.image.infrastructure.ImageRepository;
import com.fashionshop.product.product.application.AdminProductView.AdminImageView;
import com.fashionshop.product.product.application.AdminProductView.AdminVariantView;
import com.fashionshop.product.product.application.AdminProductView.Row;
import com.fashionshop.product.product.application.ProductCommand.AttributeInput;
import com.fashionshop.product.product.application.ProductDetail.AttributeView;
import com.fashionshop.product.product.domain.Product;
import com.fashionshop.product.product.domain.ProductStatus;
import com.fashionshop.product.product.infrastructure.ProductRepository;
import com.fashionshop.product.variant.domain.ProductVariant;
import com.fashionshop.product.variant.domain.VariantOptions;
import com.fashionshop.product.variant.domain.VariantStatus;
import com.fashionshop.product.variant.infrastructure.VariantRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductAdminService {

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final VariantRepository variants;
    private final ImageRepository images;
    private final AttributeRepository attributes;
    private final CatalogCache cache;
    private final Clock clock;

    ProductAdminService(
            ProductRepository products,
            CategoryRepository categories,
            VariantRepository variants,
            ImageRepository images,
            AttributeRepository attributes,
            CatalogCache cache,
            Clock clock) {
        this.products = products;
        this.categories = categories;
        this.variants = variants;
        this.images = images;
        this.attributes = attributes;
        this.cache = cache;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<Row> search(String keyword, ProductStatus status, UUID categoryId, int page, int size) {
        String pattern = keyword == null || keyword.isBlank() ? null : Validation.containsPattern(keyword.trim());
        Sort recentFirst = Sort.by(Sort.Direction.DESC, "updatedAt").and(Sort.by("id"));
        Page<Product> found =
                products.adminSearch(status, categoryId, pattern, PageRequest.of(page, size, recentFirst));
        List<UUID> ids = found.getContent().stream().map(Product::getId).toList();
        Map<UUID, List<ProductVariant>> variantsByProduct = ids.isEmpty()
                ? Map.of()
                : variants.findByProductIdIn(ids).stream().collect(Collectors.groupingBy(ProductVariant::getProductId));
        Map<UUID, List<ProductImage>> imagesByProduct = ids.isEmpty()
                ? Map.of()
                : images.findByProductIdInOrderBySortOrderAscCreatedAtAsc(ids).stream()
                        .collect(Collectors.groupingBy(ProductImage::getProductId));
        return PageResponse.of(found).map(product -> {
            List<ProductVariant> productVariants = variantsByProduct.getOrDefault(product.getId(), List.of());
            VariantOptions options = new VariantOptions(productVariants);
            return new Row(
                    product.getId(),
                    product.getCategoryId(),
                    product.getSlug(),
                    product.getName(),
                    product.getStatus(),
                    productVariants.size(),
                    options.active().size(),
                    options.isEmpty() ? null : options.minPrice(),
                    new ProductPictures(imagesByProduct.getOrDefault(product.getId(), List.of()), productVariants)
                            .thumbnail(),
                    product.getUpdatedAt());
        });
    }

    @Transactional(readOnly = true)
    public AdminProductView get(UUID productId) {
        return view(products.require(productId));
    }

    @Transactional
    public AdminProductView create(ProductCommand command) {
        requireCategory(command.categoryId());
        String slug = command.slug() != null ? command.slug() : generatedSlug(command.name());
        Product product = products.saveAndFlush(
                Product.draft(command.categoryId(), command.name(), slug, command.description(), clock.instant()));
        replaceAttributes(product.getId(), command.attributes());
        return view(product);
    }

    @Transactional
    public AdminProductView update(UUID productId, ProductCommand command, ProductStatus status) {
        Product product = products.require(productId);
        String previousSlug = product.getSlug();
        requireCategory(command.categoryId());
        Instant now = clock.instant();
        product.edit(
                command.categoryId(),
                command.name(),
                Objects.requireNonNullElse(command.slug(), product.getSlug()),
                command.description(),
                now);
        if (status != null) {
            product.changeStatus(status, variants.existsByProductIdAndStatus(productId, VariantStatus.ACTIVE), now);
        }
        products.saveAndFlush(product);
        replaceAttributes(productId, command.attributes());
        cache.evictProduct(previousSlug, product.getSlug());
        return view(product);
    }

    private void replaceAttributes(UUID productId, List<AttributeInput> inputs) {
        if (inputs == null) {
            return;
        }
        Set<String> names = new HashSet<>();
        for (AttributeInput input : inputs) {
            if (!names.add(input.name())) {
                throw Validation.invalid("attributes", "Thuộc tính " + input.name() + " bị lặp lại");
            }
        }
        attributes.deleteByProductId(productId);
        List<ProductAttribute> replacement = new ArrayList<>();
        for (int position = 0; position < inputs.size(); position++) {
            AttributeInput input = inputs.get(position);
            replacement.add(ProductAttribute.create(productId, input.name(), input.value(), position));
        }
        attributes.saveAllAndFlush(replacement);
    }

    private void requireCategory(UUID categoryId) {
        if (!categories.existsById(categoryId)) {
            throw Validation.invalid("categoryId", "Danh mục không tồn tại");
        }
    }

    private String generatedSlug(String name) {
        String base = Slugs.of(name, Product.SLUG_MAX_LENGTH);
        if (base.isEmpty()) {
            throw Validation.invalid("slug", "Không tạo được slug từ tên, vui lòng nhập slug");
        }
        return Slugs.available(base, Product.SLUG_MAX_LENGTH, products::existsBySlug);
    }

    private AdminProductView view(Product product) {
        UUID id = product.getId();
        List<ProductVariant> productVariants = variants.findByProductId(id).stream()
                .sorted(Comparator.comparingInt(ProductVariant::getSortOrder)
                        .thenComparing(ProductVariant::getCreatedAt)
                        .thenComparing(ProductVariant::getSku))
                .toList();
        ProductPictures pictures = new ProductPictures(
                images.findByProductIdInOrderBySortOrderAscCreatedAtAsc(List.of(id)), productVariants);
        return new AdminProductView(
                id,
                product.getCategoryId(),
                product.getSlug(),
                product.getName(),
                product.getDescription(),
                product.getStatus(),
                attributes.findByProductIdOrderBySortOrderAsc(id).stream()
                        .map(attribute -> new AttributeView(attribute.getName(), attribute.getValue()))
                        .toList(),
                productVariants.stream().map(AdminVariantView::of).toList(),
                pictures.all().stream()
                        .map(image -> AdminImageView.of(image, pictures.colorOf(image)))
                        .toList(),
                product.getCreatedAt(),
                product.getUpdatedAt());
    }
}
