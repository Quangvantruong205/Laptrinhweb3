package com.fashionshop.product.variant.api;

import com.fashionshop.product.product.application.AdminProductView.AdminVariantView;
import com.fashionshop.product.variant.application.VariantAdminService;
import com.fashionshop.product.variant.application.VariantAdminService.VariantChange;
import com.fashionshop.product.variant.domain.VariantStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import java.util.UUID;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/variants")
class AdminVariantController {

    private static final long MAX_PRICE = 1_000_000_000L;

    private final VariantAdminService variants;

    AdminVariantController(VariantAdminService variants) {
        this.variants = variants;
    }

    @PutMapping("/{variantId}")
    AdminVariantView update(@PathVariable UUID variantId, @Valid @RequestBody VariantUpdateRequest request) {
        return AdminVariantView.of(variants.update(
                variantId,
                new VariantChange(
                        request.price(),
                        request.compareAtPrice(),
                        request.colorHex(),
                        request.sortOrder(),
                        request.status())));
    }

    /** Không đổi được SKU, màu và size vì tồn kho và đơn hàng nhận biết biến thể qua chúng. */
    record VariantUpdateRequest(
            @NotNull(message = "Vui lòng nhập giá bán")
            @Positive(message = "Giá bán phải lớn hơn 0")
            @Max(value = MAX_PRICE, message = "Giá bán quá lớn")
            Long price,

            @Positive(message = "Giá gốc phải lớn hơn 0") @Max(value = MAX_PRICE, message = "Giá gốc quá lớn")
            Long compareAtPrice,

            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Mã màu có dạng #RRGGBB")
            String colorHex,

            Integer sortOrder,
            @NotNull(message = "Vui lòng chọn trạng thái") VariantStatus status) {}
}
