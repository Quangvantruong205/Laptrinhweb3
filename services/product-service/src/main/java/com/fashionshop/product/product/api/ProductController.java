package com.fashionshop.product.product.api;

import com.fashionshop.platform.web.PageResponse;
import com.fashionshop.product.common.Validation;
import com.fashionshop.product.product.application.ProductCatalog;
import com.fashionshop.product.product.application.ProductDetail;
import com.fashionshop.product.product.application.ProductSummary;
import com.fashionshop.product.search.application.ProductSearchService;
import com.fashionshop.product.search.domain.ProductSearchCriteria;
import com.fashionshop.product.search.domain.ProductSort;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/products")
class ProductController {

    private final ProductSearchService search;
    private final ProductCatalog catalog;

    ProductController(ProductSearchService search, ProductCatalog catalog) {
        this.search = search;
        this.catalog = catalog;
    }

    /** {@code colors}, {@code sizes} nhận nhiều giá trị: {@code sizes=S&sizes=M} hoặc {@code sizes=S,M}. */
    @GetMapping
    PageResponse<ProductSummary> list(
            @RequestParam(required = false) @Size(max = 100, message = "Từ khóa tối đa 100 ký tự") String keyword,
            @RequestParam(required = false) @Size(max = 150, message = "Danh mục không hợp lệ") String category,
            @RequestParam(required = false) @Size(max = 20, message = "Chọn tối đa 20 màu") List<String> colors,
            @RequestParam(required = false) @Size(max = 20, message = "Chọn tối đa 20 size") List<String> sizes,
            @RequestParam(required = false) @PositiveOrZero(message = "Giá không được âm") Long minPrice,
            @RequestParam(required = false) @PositiveOrZero(message = "Giá không được âm") Long maxPrice,
            @RequestParam(defaultValue = "false") boolean onSale,
            @RequestParam(defaultValue = "newest") ProductSort sort,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "page bắt đầu từ 0") int page,
            @RequestParam(defaultValue = "20")
                    @Min(value = 1, message = "size từ 1 đến 100")
                    @Max(value = PageResponse.MAX_SIZE, message = "size từ 1 đến 100")
                    int size) {
        return search.search(
                ProductSearchCriteria.of(keyword, category, colors, sizes, minPrice, maxPrice, onSale, sort),
                page,
                size);
    }

    @GetMapping("/{slug}")
    ProductDetail detail(@PathVariable String slug) {
        return catalog.detail(slug).orElseThrow(() -> Validation.notFound("Không tìm thấy sản phẩm"));
    }
}
