package com.fashionshop.product.collection.api;

import com.fashionshop.product.collection.application.AdminCollectionView;
import com.fashionshop.product.collection.application.CollectionService;
import com.fashionshop.product.collection.domain.CollectionDetails;
import com.fashionshop.product.collection.domain.CollectionType;
import com.fashionshop.product.collection.domain.ProductCollection;
import com.fashionshop.product.common.Slugs;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/collections")
class AdminCollectionController {

    private final CollectionService collections;

    AdminCollectionController(CollectionService collections) {
        this.collections = collections;
    }

    @GetMapping
    List<AdminCollectionView> list() {
        return collections.adminList();
    }

    @GetMapping("/{collectionId}")
    AdminCollectionView get(@PathVariable UUID collectionId) {
        return collections.adminGet(collectionId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminCollectionView create(@Valid @RequestBody CollectionRequest request) {
        return collections.create(request.details(), request.slug());
    }

    @PutMapping("/{collectionId}")
    AdminCollectionView update(@PathVariable UUID collectionId, @Valid @RequestBody CollectionRequest request) {
        return collections.update(collectionId, request.details(), request.slug());
    }

    /** Thay toàn bộ sản phẩm của bộ sưu tập; thứ tự trong danh sách là thứ tự hiển thị. */
    @PutMapping("/{collectionId}/products")
    AdminCollectionView replaceProducts(
            @PathVariable UUID collectionId, @Valid @RequestBody CollectionProductsRequest request) {
        return collections.replaceProducts(collectionId, request.productIds());
    }

    record CollectionRequest(
            @NotBlank(message = "Vui lòng nhập tên bộ sưu tập")
            @Size(max = ProductCollection.NAME_MAX_LENGTH, message = "Tên bộ sưu tập tối đa 120 ký tự")
            String name,

            @Size(max = ProductCollection.SLUG_MAX_LENGTH, message = "Slug tối đa 150 ký tự")
            @Pattern(regexp = Slugs.PATTERN, message = Slugs.PATTERN_MESSAGE)
            String slug,

            @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
            String description,

            @Size(max = 1000, message = "Đường dẫn ảnh tối đa 1000 ký tự")
            @Pattern(regexp = "^https?://\\S+$", message = "Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://")
            String coverImageUrl,

            CollectionType type,
            Boolean active,
            Integer sortOrder) {

        CollectionDetails details() {
            return new CollectionDetails(
                    name,
                    description,
                    coverImageUrl,
                    Objects.requireNonNullElse(type, CollectionType.MANUAL),
                    Objects.requireNonNullElse(active, true),
                    Objects.requireNonNullElse(sortOrder, 0));
        }
    }

    record CollectionProductsRequest(
            @NotNull(message = "Vui lòng gửi danh sách sản phẩm")
            @Size(max = 200, message = "Một bộ sưu tập có tối đa 200 sản phẩm")
            List<@NotNull UUID> productIds) {}
}
