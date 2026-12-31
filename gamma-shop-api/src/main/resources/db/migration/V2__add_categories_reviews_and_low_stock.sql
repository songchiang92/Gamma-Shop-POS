-- Version 2: product categories, customer reviews and low-stock alerts.

CREATE TABLE categories (
    id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE reviews (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT        NOT NULL,
    user_id    BIGINT        NOT NULL,
    rating     INT           NOT NULL,              -- 1 to 5
    comment    VARCHAR(1000),
    created_at DATETIME,
    updated_at DATETIME,
    UNIQUE KEY uk_review_product_user (product_id, user_id),   -- one review per customer and product
    CONSTRAINT fk_review_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_review_user    FOREIGN KEY (user_id)    REFERENCES users (id)    ON DELETE CASCADE
);

ALTER TABLE products
    ADD COLUMN category_id         BIGINT NULL AFTER description,
    ADD COLUMN low_stock_threshold INT    NOT NULL DEFAULT 5 AFTER slot_quantity,   -- alert admins at or below this
    ADD CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL;
