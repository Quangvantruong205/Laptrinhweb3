package com.fashionshop.product.collection.infrastructure;

import com.fashionshop.product.collection.domain.CollectionType;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class CollectionMembership {

    private final JdbcClient jdbc;

    CollectionMembership(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<UUID> productIds(UUID collectionId) {
        return jdbc.sql("""
                        SELECT product_id FROM collection_products
                        WHERE collection_id = :collectionId
                        ORDER BY sort_order, product_id""")
                .param("collectionId", collectionId.toString())
                .query((rs, row) -> UUID.fromString(rs.getString(1)))
                .list();
    }

    public void replace(UUID collectionId, List<UUID> productIds) {
        jdbc.sql("DELETE FROM collection_products WHERE collection_id = :collectionId")
                .param("collectionId", collectionId.toString())
                .update();
        for (int position = 0; position < productIds.size(); position++) {
            jdbc.sql("""
                            INSERT INTO collection_products (collection_id, product_id, sort_order)
                            VALUES (:collectionId, :productId, :position)""")
                    .param("collectionId", collectionId.toString())
                    .param("productId", productIds.get(position).toString())
                    .param("position", position)
                    .update();
        }
    }

    public Set<UUID> shownBy(CollectionType type, Collection<UUID> productIds) {
        if (productIds.isEmpty()) {
            return Set.of();
        }
        return new HashSet<>(jdbc.sql("""
                        SELECT DISTINCT cp.product_id
                        FROM collection_products cp
                        JOIN collections c ON c.id = cp.collection_id
                        WHERE c.collection_type = :type AND c.is_active = 1 AND cp.product_id IN (:productIds)""")
                .param("type", type.name())
                .param("productIds", productIds.stream().map(UUID::toString).toList())
                .query((rs, row) -> UUID.fromString(rs.getString(1)))
                .list());
    }

    public Map<UUID, List<UUID>> allProductIds() {
        Map<UUID, List<UUID>> byCollection = new HashMap<>();
        jdbc.sql(
                        "SELECT collection_id, product_id FROM collection_products ORDER BY collection_id, sort_order, product_id")
                .query(rs -> {
                    byCollection
                            .computeIfAbsent(UUID.fromString(rs.getString(1)), key -> new ArrayList<>())
                            .add(UUID.fromString(rs.getString(2)));
                });
        return byCollection;
    }
}
