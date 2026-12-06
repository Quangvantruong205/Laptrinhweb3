-- Flyway migration V1 - Product Service (product_db)
-- Extracted unchanged from schema.sql v2.1 (CREATE DATABASE / USE removed: the database and
-- the service account are created by infrastructure/mysql/init/01-create-databases.sh).
-- Never edit a migration that has already run; add V2__*.sql instead.

-- Fixes the connection character set so string literals inside CHECK constraints are stored as utf8mb4
-- regardless of the client that runs the migration.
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

-- Search note: the default InnoDB FULLTEXT parser ignores tokens shorter than
-- innodb_ft_min_token_size (3), so short Vietnamese words such as "ao" would never match.
-- The MVP therefore searches with a prefix/contains LIKE on name (idx_products_name).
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

-- color_name / size_label are NOT NULL on purpose: a UNIQUE key treats NULLs as distinct,
-- which would allow duplicate free-size variants. Use 'DEFAULT' / 'ONE_SIZE' when n/a.
-- Business rows are never hard-deleted: deactivate via status. Deleting a product that still
-- has variants is blocked (RESTRICT) because inventory/orders reference variant ids externally.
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

-- variant_id NULL = product-level image. When set, the composite FK guarantees the
-- variant belongs to the same product as the image.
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

-- Merchandising groups. "Featured" is a collection (no is_featured flag on products).
-- ON_SALE is derived from active Flash Sale campaigns, never stored here.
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
