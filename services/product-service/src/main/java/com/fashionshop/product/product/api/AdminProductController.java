package com.fashionshop.product.product.api;

import com.fashionshop.platform.web.PageResponse;
import com.fashionshop.product.attribute.domain.ProductAttribute;
import com.fashionshop.product.common.Slugs;
import com.fashionshop.product.image.application.ImageAdminService;
import com.fashionshop.product.image.application.ImageAdminService.AddedImage;
import com.fashionshop.product.image.application.ImageAdminService.NewImage;
import com.fashionshop.product.image.domain.ProductImage;
import com.fashionshop.product.product.application.AdminProductView;
import com.fashionshop.product.product.application.AdminProductView.AdminImageView;
import com.fashionshop.product.product.application.AdminProductView.AdminVariantView;
import com.fashionshop.product.product.application.AdminProductView.Row;
import com.fashionshop.product.product.application.ProductAdminService;
import com.fashionshop.product.product.application.ProductCommand;
import com.fashionshop.product.product.application.ProductCommand.AttributeInput;
import com.fashionshop.product.product.domain.Product;
import com.fashionshop.product.product.domain.ProductStatus;
import com.fashionshop.product.variant.application.VariantAdminService;
import com.fashionshop.product.variant.application.VariantAdminService.NewVariant;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/products")
class AdminProductController {

    static final String SKU_PATTERN = "^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$";
    static final String HEX_PATTERN = "^#[0-9A-Fa-f]{6}$";
    static final long MAX_PRICE = 1_000_000_000L;

    private final ProductAdminService products;
    private final VariantAdminService variants;
    private final ImageAdminService images;

    AdminProductController(ProductAdminService products, VariantAdminService variants, ImageAdminService images) {
        this.products = products;
        this.variants = variants;
        this.images = images;
    }

    @GetMapping
    PageResponse<Row> list(
            @RequestParam(required = false) @Size(max = 100, message = "Từ khóa tối đa 100 ký tự") String keyword,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "page bắt đầu từ 0") int page,
            @RequestParam(defaultValue = "20")
                    @Min(value = 1, message = "size từ 1 đến 100")
                    @Max(value = PageResponse.MAX_SIZE, message = "size từ 1 đến 100")
                    int size) {
        return products.search(keyword, status, categoryId, page, size);
    }

    @GetMapping("/{productId}")
    AdminProductView get(@PathVariable UUID productId) {
        return products.get(productId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminProductView create(@Valid @RequestBody ProductRequest request) {
        return products.create(request.command());
    }

    @PutMapping("/{productId}")
    AdminProductView update(@PathVariable UUID productId, @Valid @RequestBody ProductRequest request) {
        return products.update(productId, request.command(), request.status());
    }

    @PostMapping("/{productId}/variants")
    @ResponseStatus(HttpStatus.CREATED)
    AdminVariantView addVariant(@PathVariable UUID productId, @Valid @RequestBody VariantRequest request) {
        return AdminVariantView.of(variants.add(
                productId,
                new NewVariant(
                        request.sku(),
                        request.color(),
                        request.colorHex(),
                        request.size(),
                        request.price(),
                        request.compareAtPrice(),
                        request.sortOrder())));
    }

    @PostMapping("/{productId}/images")
    @ResponseStatus(HttpStatus.CREATED)
    AdminImageView addImage(@PathVariable UUID productId, @Valid @RequestBody ImageRequest request) {
        AddedImage added = images.add(
                productId, new NewImage(request.url(), request.altText(), request.color(), request.sortOrder()));
        return AdminImageView.of(added.image(), added.color());
    }

    record ProductRequest(
            @NotNull(message = "Vui lòng chọn danh mục") UUID categoryId,

            @NotBlank(message = "Vui lòng nhập tên sản phẩm")
            @Size(max = Product.NAME_MAX_LENGTH, message = "Tên sản phẩm tối đa 220 ký tự")
            String name,

            @Size(max = Product.SLUG_MAX_LENGTH, message = "Slug tối đa 240 ký tự")
            @Pattern(regexp = Slugs.PATTERN, message = Slugs.PATTERN_MESSAGE)
            String slug,

            @Size(max = 5000, message = "Mô tả tối đa 5000 ký tự")
            String description,

            @Size(max = 20, message = "Tối đa 20 thuộc tính")
            List<@Valid @NotNull AttributeRequest> attributes,

            ProductStatus status) {

        ProductCommand command() {
            return new ProductCommand(
                    categoryId,
                    name,
                    slug,
                    description,
                    attributes == null
                            ? null
                            : attributes.stream()
                                    .map(attribute -> new AttributeInput(attribute.name(), attribute.value()))
                                    .toList());
        }
    }

    record AttributeRequest(
            @NotBlank(message = "Vui lòng nhập tên thuộc tính")
            @Pattern(
                    regexp = ProductAttribute.NAME_PATTERN,
                    message = "Tên thuộc tính là khóa chữ thường không dấu, ví dụ material, fit")
            String name,

            @NotBlank(message = "Vui lòng nhập giá trị thuộc tính")
            @Size(max = 500, message = "Giá trị thuộc tính tối đa 500 ký tự")
            String value) {}

    record VariantRequest(
            @NotBlank(message = "Vui lòng nhập SKU")
            @Pattern(
                    regexp = SKU_PATTERN,
                    message = "SKU gồm chữ, số, dấu chấm, gạch ngang, gạch dưới; tối đa 80 ký tự")
            String sku,

            @Size(max = 80, message = "Tên màu tối đa 80 ký tự")
            String color,

            @Pattern(regexp = HEX_PATTERN, message = "Mã màu có dạng #RRGGBB")
            String colorHex,

            @Size(max = 30, message = "Size tối đa 30 ký tự")
            String size,

            @NotNull(message = "Vui lòng nhập giá bán")
            @Positive(message = "Giá bán phải lớn hơn 0")
            @Max(value = MAX_PRICE, message = "Giá bán quá lớn")
            Long price,

            @Positive(message = "Giá gốc phải lớn hơn 0") @Max(value = MAX_PRICE, message = "Giá gốc quá lớn")
            Long compareAtPrice,

            Integer sortOrder) {}

    record ImageRequest(
            @NotBlank(message = "Vui lòng nhập đường dẫn ảnh")
            @Size(max = ProductImage.URL_MAX_LENGTH, message = "Đường dẫn ảnh tối đa 1000 ký tự")
            @Pattern(regexp = "^https?://\\S+$", message = "Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://")
            String url,

            @Size(max = 255, message = "Mô tả ảnh tối đa 255 ký tự")
            String altText,

            @Size(max = 80, message = "Tên màu tối đa 80 ký tự")
            String color,

            Integer sortOrder) {}
}
