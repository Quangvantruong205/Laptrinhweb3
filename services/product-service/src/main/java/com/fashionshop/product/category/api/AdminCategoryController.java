package com.fashionshop.product.category.api;

import com.fashionshop.product.category.application.CategoryCommand;
import com.fashionshop.product.category.application.CategoryNode;
import com.fashionshop.product.category.application.CategoryService;
import com.fashionshop.product.category.domain.Category;
import com.fashionshop.product.category.domain.CategoryStatus;
import com.fashionshop.product.common.Slugs;
import com.fashionshop.product.common.Validation;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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
@RequestMapping("/api/v1/admin/categories")
class AdminCategoryController {

    private final CategoryService categories;

    AdminCategoryController(CategoryService categories) {
        this.categories = categories;
    }

    @GetMapping
    List<CategoryNode> tree() {
        return categories.tree(true);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    CategoryResponse create(@Valid @RequestBody CategoryRequest request) {
        return CategoryResponse.of(categories.create(request.command()));
    }

    @PutMapping("/{categoryId}")
    CategoryResponse update(@PathVariable UUID categoryId, @Valid @RequestBody CategoryRequest request) {
        if (request.status() == null) {
            throw Validation.invalid("status", "Vui lòng chọn trạng thái");
        }
        return CategoryResponse.of(categories.update(categoryId, request.command(), request.status()));
    }

    record CategoryRequest(
            @NotBlank(message = "Vui lòng nhập tên danh mục")
            @Size(max = Category.NAME_MAX_LENGTH, message = "Tên danh mục tối đa 120 ký tự")
            String name,

            @Size(max = Category.SLUG_MAX_LENGTH, message = "Slug tối đa 150 ký tự")
            @Pattern(regexp = Slugs.PATTERN, message = Slugs.PATTERN_MESSAGE)
            String slug,

            UUID parentId,

            @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
            String description,

            Integer sortOrder,
            CategoryStatus status) {

        CategoryCommand command() {
            return new CategoryCommand(parentId, name, slug, description, Objects.requireNonNullElse(sortOrder, 0));
        }
    }

    record CategoryResponse(
            UUID id,
            UUID parentId,
            String slug,
            String name,
            String description,
            int sortOrder,
            CategoryStatus status) {

        static CategoryResponse of(Category category) {
            return new CategoryResponse(
                    category.getId(),
                    category.getParentId(),
                    category.getSlug(),
                    category.getName(),
                    category.getDescription(),
                    category.getSortOrder(),
                    category.getStatus());
        }
    }
}
