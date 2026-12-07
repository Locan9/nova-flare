CREATE DATABASE IF NOT EXISTS novaflare_db;
USE novaflare_db;

CREATE TABLE IF NOT EXISTS wardrobe_items (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    item_name VARCHAR(100) NOT NULL,
    color VARCHAR(50) NOT NULL,
    category VARCHAR(50) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS saved_outfits (
    outfit_id INT AUTO_INCREMENT PRIMARY KEY,
    outfit_name VARCHAR(150) NOT NULL,
    occasion VARCHAR(100) NOT NULL,
    item1_id INT NOT NULL,
    item2_id INT NOT NULL,
    FOREIGN KEY (item1_id) REFERENCES wardrobe_items(item_id) ON DELETE CASCADE,
    FOREIGN KEY (item2_id) REFERENCES wardrobe_items(item_id) ON DELETE CASCADE
) ENGINE=InnoDB;