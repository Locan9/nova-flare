PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS wardrobe_items (
    item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name TEXT NOT NULL CHECK(length(trim(item_name)) > 0),
    color TEXT NOT NULL CHECK(length(trim(color)) > 0),
    category TEXT NOT NULL CHECK(length(trim(category)) > 0)
);

CREATE TABLE IF NOT EXISTS saved_outfits (
    outfit_id INTEGER PRIMARY KEY AUTOINCREMENT,
    outfit_name TEXT NOT NULL CHECK(length(trim(outfit_name)) > 0),
    occasion TEXT NOT NULL CHECK(length(trim(occasion)) > 0),
    item1_id INTEGER NOT NULL,
    item2_id INTEGER NOT NULL,
    FOREIGN KEY (item1_id) REFERENCES wardrobe_items(item_id) ON DELETE CASCADE,
    FOREIGN KEY (item2_id) REFERENCES wardrobe_items(item_id) ON DELETE CASCADE
);