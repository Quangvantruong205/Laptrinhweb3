-- Lấy nguyên từ schema.sql v2.1, bỏ CREATE DATABASE / USE: database và tài khoản do
-- infrastructure/mysql/init/01-create-databases.sh tạo. Không sửa migration đã chạy, hãy thêm file mới.

-- Cố định bảng mã kết nối để chuỗi trong CHECK luôn lưu dạng utf8mb4, dù chạy migration bằng client nào
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS categories (
    id CHAR(36) NOT NULL,
    parent_id CHAR(36) NULL,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(150) NOT NULL,
    description VARCHAR(500) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_categories_slug (slug),
    KEY idx_categories_parent_sort (parent_id, sort_order),
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories(id),
    CONSTRAINT chk_categories_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB;

-- FULLTEXT mặc định của InnoDB bỏ qua từ ngắn hơn 3 ký tự (innodb_ft_min_token_size), nên từ ngắn
-- như "ao" không bao giờ khớp. MVP tìm bằng LIKE trên name (idx_products_name).
CREATE TABLE IF NOT EXISTS products (
    id CHAR(36) NOT NULL,
    category_id CHAR(36) NOT NULL,
    name VARCHAR(220) NOT NULL,
    slug VARCHAR(240) NOT NULL,
    description TEXT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_products_slug (slug),
    KEY idx_products_category_status (category_id, status),
    KEY idx_products_status_created (status, created_at),
    KEY idx_products_name (name),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT chk_products_status CHECK (status IN ('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED'))
) ENGINE=InnoDB;

-- color_name / size_label cố ý NOT NULL: khoá UNIQUE coi các NULL là khác nhau nên sẽ cho trùng biến thể
-- không màu/không size. Không có thì dùng 'DEFAULT' / 'ONE_SIZE'.
-- Không xoá hẳn dữ liệu nghiệp vụ, chỉ đổi status. Không xoá được sản phẩm còn biến thể (RESTRICT)
-- vì tồn kho và đơn hàng tham chiếu id biến thể.
CREATE TABLE IF NOT EXISTS product_variants (
    id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL,
    sku VARCHAR(80) NOT NULL,
    color_name VARCHAR(80) NOT NULL DEFAULT 'DEFAULT',
    color_hex CHAR(7) NULL,
    size_label VARCHAR(30) NOT NULL DEFAULT 'ONE_SIZE',
    price DECIMAL(14,0) NOT NULL,
    compare_at_price DECIMAL(14,0) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_variants_sku (sku),
    UNIQUE KEY uk_variants_product_color_size (product_id, color_name, size_label),
    UNIQUE KEY uk_variants_id_product (id, product_id),
    KEY idx_variants_product_status (product_id, status, sort_order),
    CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    CONSTRAINT chk_variants_price CHECK (price >= 0 AND (compare_at_price IS NULL OR compare_at_price >= price)),
    CONSTRAINT chk_variants_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'OUT_OF_CATALOG'))
) ENGINE=InnoDB;

-- variant_id NULL là ảnh chung của sản phẩm. Khi có giá trị, khoá ngoại kép đảm bảo biến thể
-- thuộc cùng sản phẩm với ảnh.
CREATE TABLE IF NOT EXISTS product_images (
    id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL,
    variant_id CHAR(36) NULL COMMENT 'NULL = product-level image; set = variant/color-specific image',
    image_url VARCHAR(1000) NOT NULL,
    alt_text VARCHAR(255) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_product_images_product_sort (product_id, sort_order),
    KEY idx_product_images_variant_sort (variant_id, product_id, sort_order),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_product_images_variant FOREIGN KEY (variant_id, product_id)
        REFERENCES product_variants(id, product_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_attributes (
    id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL,
    attribute_name VARCHAR(80) NOT NULL COMMENT 'e.g. material, fit, composition, design_detail',
    attribute_value VARCHAR(500) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_product_attribute_name (product_id, attribute_name),
    CONSTRAINT fk_product_attributes_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Nhóm sản phẩm để trưng bày. "Nổi bật" là một bộ sưu tập (products không có cờ is_featured).
-- Không lưu nhóm ON_SALE ở đây, sản phẩm đang giảm giá được tính lúc truy vấn.
CREATE TABLE IF NOT EXISTS collections (
    id CHAR(36) NOT NULL,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(150) NOT NULL,
    description VARCHAR(500) NULL,
    collection_type VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_collections_slug (slug),
    CONSTRAINT chk_collections_type CHECK (collection_type IN ('MANUAL', 'NEW_ARRIVALS', 'BEST_SELLER', 'FEATURED'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS collection_products (
    collection_id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (collection_id, product_id),
    KEY idx_collection_products_sort (collection_id, sort_order),
    CONSTRAINT fk_collection_products_collection FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
    CONSTRAINT fk_collection_products_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;
