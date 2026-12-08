package com.fashionshop.product.category.application;

import com.fashionshop.product.category.domain.Category;
import com.fashionshop.product.category.domain.CategoryStatus;
import com.fashionshop.product.category.infrastructure.CategoryRepository;
import com.fashionshop.product.common.CatalogCache;
import com.fashionshop.product.common.Slugs;
import com.fashionshop.product.common.Validation;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    private static final Comparator<Category> MENU_ORDER =
            Comparator.comparingInt(Category::getSortOrder).thenComparing(Category::getName);

    private final CategoryRepository categories;
    private final CatalogCache cache;
    private final Clock clock;

    CategoryService(CategoryRepository categories, CatalogCache cache, Clock clock) {
        this.categories = categories;
        this.cache = cache;
        this.clock = clock;
    }

    /** Shop chỉ thấy danh mục đang bật và nằm dưới danh mục cha đang bật; chỉ cây của shop được cache. */
    @Cacheable(
            cacheNames = CatalogCache.CATEGORY,
            key = "'" + CatalogCache.CATEGORY_TREE + "'",
            condition = "!#includeInactive")
    @Transactional(readOnly = true)
    public List<CategoryNode> tree(boolean includeInactive) {
        List<Category> visible = categories.findAll().stream()
                .filter(category -> includeInactive || category.isActive())
                .sorted(MENU_ORDER)
                .toList();
        Map<UUID, List<Category>> byParent = visible.stream()
                .filter(category -> category.getParentId() != null)
                .collect(Collectors.groupingBy(Category::getParentId));
        return visible.stream()
                .filter(category -> category.getParentId() == null)
                .map(root -> node(root, byParent))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Category> path(UUID categoryId) {
        Map<UUID, Category> all =
                categories.findAll().stream().collect(Collectors.toMap(Category::getId, Function.identity()));
        LinkedList<Category> path = new LinkedList<>();
        Category current = all.get(categoryId);
        while (current != null && path.size() < all.size()) {
            path.addFirst(current);
            current = current.getParentId() == null ? null : all.get(current.getParentId());
        }
        return path;
    }

    @Transactional
    public Category create(CategoryCommand command) {
        validateParent(null, command.parentId());
        String slug = command.slug() != null ? command.slug() : generatedSlug(command.name());
        Category created = categories.saveAndFlush(Category.create(
                command.parentId(), command.name(), slug, command.description(), command.sortOrder(), clock.instant()));
        cache.evictCategoryTree();
        return created;
    }

    @Transactional
    public Category update(UUID categoryId, CategoryCommand command, CategoryStatus status) {
        Category category =
                categories.findById(categoryId).orElseThrow(() -> Validation.notFound("Không tìm thấy danh mục"));
        validateParent(category, command.parentId());
        category.update(
                command.parentId(),
                command.name(),
                Objects.requireNonNullElse(command.slug(), category.getSlug()),
                command.description(),
                command.sortOrder(),
                status,
                clock.instant());
        Category saved = categories.saveAndFlush(category);
        cache.evictCategoryTree();
        // Chi tiết sản phẩm chứa đường dẫn danh mục (tên, slug, danh mục cha)
        cache.evictAllProducts();
        return saved;
    }

    /** Menu chỉ có hai cấp: danh mục con phải nằm dưới danh mục gốc, danh mục đã có con thì phải là gốc. */
    private void validateParent(Category category, UUID parentId) {
        if (parentId == null) {
            return;
        }
        if (category != null && parentId.equals(category.getId())) {
            throw Validation.invalid("parentId", "Danh mục không thể là danh mục cha của chính nó");
        }
        Category parent = categories
                .findById(parentId)
                .orElseThrow(() -> Validation.invalid("parentId", "Danh mục cha không tồn tại"));
        if (parent.getParentId() != null) {
            throw Validation.invalid("parentId", "Chỉ hỗ trợ danh mục hai cấp: danh mục cha phải là danh mục gốc");
        }
        if (category != null && categories.existsByParentId(category.getId())) {
            throw Validation.invalid("parentId", "Danh mục đang có danh mục con nên phải là danh mục gốc");
        }
    }

    private String generatedSlug(String name) {
        String base = Slugs.of(name, Category.SLUG_MAX_LENGTH);
        if (base.isEmpty()) {
            throw Validation.invalid("slug", "Không tạo được slug từ tên, vui lòng nhập slug");
        }
        return Slugs.available(base, Category.SLUG_MAX_LENGTH, categories::existsBySlug);
    }

    private static CategoryNode node(Category category, Map<UUID, List<Category>> byParent) {
        List<CategoryNode> children = new ArrayList<>();
        for (Category child : byParent.getOrDefault(category.getId(), List.of())) {
            children.add(node(child, byParent));
        }
        return new CategoryNode(
                category.getId(),
                category.getParentId(),
                category.getSlug(),
                category.getName(),
                category.getDescription(),
                category.getSortOrder(),
                category.getStatus(),
                children);
    }
}
