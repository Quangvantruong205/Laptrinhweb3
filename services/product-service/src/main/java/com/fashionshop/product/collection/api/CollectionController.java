package com.fashionshop.product.collection.api;

import com.fashionshop.platform.web.PageResponse;
import com.fashionshop.product.collection.application.CollectionPage;
import com.fashionshop.product.collection.application.CollectionService;
import com.fashionshop.product.collection.application.CollectionView;
import com.fashionshop.product.collection.domain.CollectionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/collections")
class CollectionController {

    private final CollectionService collections;

    CollectionController(CollectionService collections) {
        this.collections = collections;
    }

    @GetMapping
    List<CollectionView> list(@RequestParam(required = false) CollectionType type) {
        return collections.list(type);
    }

    @GetMapping("/{slug}")
    CollectionPage detail(
            @PathVariable String slug,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "page bắt đầu từ 0") int page,
            @RequestParam(defaultValue = "20")
                    @Min(value = 1, message = "size từ 1 đến 100")
                    @Max(value = PageResponse.MAX_SIZE, message = "size từ 1 đến 100")
                    int size) {
        return collections.detail(slug, page, size);
    }
}
