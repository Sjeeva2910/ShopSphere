USE shopsphere;
ALTER TABLE products ADD CONSTRAINT chk_price CHECK (price > 0);
ALTER TABLE cart_items ADD CONSTRAINT chk_cart_qty CHECK (quantity > 0);
ALTER TABLE order_items ADD CONSTRAINT chk_item CHECK (quantity > 0 AND price > 0);
ALTER TABLE orders ADD CONSTRAINT chk_total CHECK (total > 0);
