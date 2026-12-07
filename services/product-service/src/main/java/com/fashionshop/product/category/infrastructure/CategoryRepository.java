package com.fashionshop.product.category.infrastructure;

import com.fashionshop.product.category.domain.Category;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, UUID> {

    boolean existsBySlug(String slug);

    boolean existsByParentId(UUID parentId);
}
