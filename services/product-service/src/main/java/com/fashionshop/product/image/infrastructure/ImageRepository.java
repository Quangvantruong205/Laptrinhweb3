package com.fashionshop.product.image.infrastructure;

import com.fashionshop.product.image.domain.ProductImage;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ImageRepository extends JpaRepository<ProductImage, UUID> {

    List<ProductImage> findByProductIdInOrderBySortOrderAscCreatedAtAsc(Collection<UUID> productIds);

    @Query("select coalesce(max(i.sortOrder), -1) from ProductImage i where i.productId = :productId")
    int maxSortOrder(UUID productId);
}
