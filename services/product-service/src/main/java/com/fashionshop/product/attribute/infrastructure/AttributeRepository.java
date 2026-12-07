package com.fashionshop.product.attribute.infrastructure;

import com.fashionshop.product.attribute.domain.ProductAttribute;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AttributeRepository extends JpaRepository<ProductAttribute, UUID> {

    List<ProductAttribute> findByProductIdOrderBySortOrderAsc(UUID productId);

    // Xoá hàng loạt chạy ngay; xoá qua entity sẽ chạy sau lệnh thêm dòng mới và vi phạm khoá unique
    @Modifying(flushAutomatically = true)
    @Query("delete from ProductAttribute a where a.productId = :productId")
    void deleteByProductId(UUID productId);
}
