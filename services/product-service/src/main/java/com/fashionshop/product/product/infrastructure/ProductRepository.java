package com.fashionshop.product.product.infrastructure;

import com.fashionshop.product.common.Validation;
import com.fashionshop.product.product.domain.Product;
import com.fashionshop.product.product.domain.ProductStatus;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProductRepository extends JpaRepository<Product, UUID> {

    default Product require(UUID productId) {
        return findById(productId).orElseThrow(() -> Validation.notFound("Không tìm thấy sản phẩm"));
    }

    Optional<Product> findBySlug(String slug);

    boolean existsBySlug(String slug);

    /** {@code pattern} là mẫu LIKE đã escape bằng {@code !}, so với tên và mọi SKU. */
    @Query("""
            select p from Product p
            where (:status is null or p.status = :status)
              and (:categoryId is null or p.categoryId = :categoryId)
              and (:pattern is null
                   or p.name like :pattern escape '!'
                   or exists (select v.id from ProductVariant v
                              where v.productId = p.id and v.sku like :pattern escape '!'))
            """)
    Page<Product> adminSearch(ProductStatus status, UUID categoryId, String pattern, Pageable pageable);
}
