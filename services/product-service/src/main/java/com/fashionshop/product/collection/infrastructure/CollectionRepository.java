package com.fashionshop.product.collection.infrastructure;

import com.fashionshop.product.collection.domain.ProductCollection;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CollectionRepository extends JpaRepository<ProductCollection, UUID> {

    Optional<ProductCollection> findBySlug(String slug);

    boolean existsBySlug(String slug);
}
