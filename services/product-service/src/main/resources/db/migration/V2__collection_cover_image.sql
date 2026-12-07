-- Trang Bộ sưu tập hiện ảnh bìa cho mỗi bộ sưu tập, lưu dạng URL như product_images.
ALTER TABLE collections
    ADD COLUMN cover_image_url VARCHAR(1000) NULL AFTER description;
