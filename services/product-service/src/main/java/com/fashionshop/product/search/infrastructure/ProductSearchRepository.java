package com.fashionshop.product.search.infrastructure;

import com.fashionshop.product.common.Validation;
import com.fashionshop.product.search.domain.ProductSearchCriteria;
import com.fashionshop.product.search.domain.ProductSort;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Tìm tên bằng LIKE vì FULLTEXT của InnoDB bỏ qua từ dưới 3 chữ cái như "áo". */
@Repository
public class ProductSearchRepository {

    private static final String ACTIVE_VARIANT =
            "SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.status = 'ACTIVE'";

    private static final String CATEGORY_AND_CHILDREN = """
            SELECT c.id FROM categories c
            JOIN categories root ON c.id = root.id OR c.parent_id = root.id
            WHERE root.slug = :category AND root.status = 'ACTIVE' AND c.status = 'ACTIVE'""";

    private static final String MIN_PRICE = """
            (SELECT MIN(mp.price) FROM product_variants mp WHERE mp.product_id = p.id AND mp.status = 'ACTIVE')""";

    private static final String BEST_SELLER_POSITION = """
            (SELECT MIN(cp.sort_order) FROM collection_products cp
             JOIN collections bs ON bs.id = cp.collection_id
             WHERE cp.product_id = p.id AND bs.collection_type = 'BEST_SELLER' AND bs.is_active = 1)""";

    private final JdbcClient jdbc;

    ProductSearchRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Page<UUID> search(ProductSearchCriteria criteria, Pageable pageable) {
        Map<String, Object> params = new HashMap<>();
        StringBuilder variant = new StringBuilder(ACTIVE_VARIANT);
        if (!criteria.colors().isEmpty()) {
            variant.append(" AND v.color_name IN (:colors)");
            params.put("colors", criteria.colors());
        }
        if (!criteria.sizes().isEmpty()) {
            variant.append(" AND v.size_label IN (:sizes)");
            params.put("sizes", criteria.sizes());
        }
        if (criteria.minPrice() != null) {
            variant.append(" AND v.price >= :minPrice");
            params.put("minPrice", criteria.minPrice());
        }
        if (criteria.maxPrice() != null) {
            variant.append(" AND v.price <= :maxPrice");
            params.put("maxPrice", criteria.maxPrice());
        }
        if (criteria.onSale()) {
            variant.append(" AND v.compare_at_price > v.price");
        }

        StringBuilder where = new StringBuilder(" WHERE p.status = 'ACTIVE' AND EXISTS (")
                .append(variant)
                .append(')');
        if (criteria.category() != null) {
            where.append(" AND p.category_id IN (")
                    .append(CATEGORY_AND_CHILDREN)
                    .append(')');
            params.put("category", criteria.category());
        }
        List<String> words = criteria.keywordWords();
        for (int i = 0; i < words.size(); i++) {
            where.append(" AND p.name LIKE :word").append(i).append(" ESCAPE '!'");
            params.put("word" + i, Validation.containsPattern(words.get(i)));
        }

        return page(" FROM products p" + where, orderBy(criteria.sort()), params, pageable);
    }

    public Page<UUID> inCollection(UUID collectionId, Pageable pageable) {
        String from = " FROM collection_products cp JOIN products p ON p.id = cp.product_id"
                + " WHERE cp.collection_id = :collectionId AND p.status = 'ACTIVE' AND EXISTS (" + ACTIVE_VARIANT + ")";
        Map<String, Object> params = new HashMap<>();
        params.put("collectionId", collectionId.toString());
        return page(from, "cp.sort_order, p.created_at DESC, p.id", params, pageable);
    }

    private Page<UUID> page(String from, String orderBy, Map<String, Object> params, Pageable pageable) {
        long total = jdbc.sql("SELECT COUNT(*)" + from)
                .params(params)
                .query(Long.class)
                .single();
        if (pageable.getOffset() >= total) {
            return new PageImpl<>(List.of(), pageable, total);
        }
        params.put("limit", pageable.getPageSize());
        params.put("offset", pageable.getOffset());
        List<UUID> ids = jdbc.sql("SELECT p.id" + from + " ORDER BY " + orderBy + " LIMIT :limit OFFSET :offset")
                .params(params)
                .query((rs, row) -> UUID.fromString(rs.getString(1)))
                .list();
        return new PageImpl<>(ids, pageable, total);
    }

    // Thêm p.id cuối cùng để các trang không bị lẫn khi nhiều sản phẩm bằng nhau ở các cột trước
    private static String orderBy(ProductSort sort) {
        return switch (sort) {
            case NEWEST -> "p.created_at DESC, p.id";
            case PRICE_ASC -> MIN_PRICE + " ASC, p.created_at DESC, p.id";
            case PRICE_DESC -> MIN_PRICE + " DESC, p.created_at DESC, p.id";
            case BEST_SELLER ->
                BEST_SELLER_POSITION + " IS NULL, " + BEST_SELLER_POSITION + ", p.created_at DESC, p.id";
        };
    }
}
