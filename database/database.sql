CREATE DATABASE IF NOT EXISTS shopsphere;
USE shopsphere;
CREATE TABLE users (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL, role ENUM('user','admin') NOT NULL DEFAULT 'user', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE categories (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80) NOT NULL UNIQUE);
CREATE TABLE products (id INT AUTO_INCREMENT PRIMARY KEY, category_id INT NOT NULL, name VARCHAR(150) NOT NULL, description TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL, stock INT UNSIGNED NOT NULL DEFAULT 0, image_url VARCHAR(255), is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (category_id) REFERENCES categories(id));
CREATE TABLE cart_items (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, product_id INT NOT NULL, quantity INT UNSIGNED NOT NULL,
  UNIQUE (user_id, product_id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE, FOREIGN KEY (product_id) REFERENCES products(id));
CREATE TABLE orders (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, customer_name VARCHAR(100) NOT NULL, address VARCHAR(500) NOT NULL,
  phone VARCHAR(15) NOT NULL, total DECIMAL(12,2) NOT NULL, payment_method ENUM('COD') NOT NULL DEFAULT 'COD',
  status ENUM('Pending','Confirmed','Shipped','Delivered','Cancelled') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id));
CREATE TABLE order_items (id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, product_id INT NOT NULL, product_name VARCHAR(150) NOT NULL,
  price DECIMAL(10,2) NOT NULL, quantity INT UNSIGNED NOT NULL, FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id));
INSERT INTO categories (name) VALUES ('Electronics'),('Fashion'),('Books'),('Home');
ALTER TABLE products ADD CONSTRAINT chk_price CHECK (price > 0);
ALTER TABLE cart_items ADD CONSTRAINT chk_cart_qty CHECK (quantity > 0);
ALTER TABLE order_items ADD CONSTRAINT chk_item CHECK (quantity > 0 AND price > 0);
ALTER TABLE orders ADD CONSTRAINT chk_total CHECK (total > 0);
