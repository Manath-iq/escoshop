CREATE TABLE IF NOT EXISTS stock_alerts (user_id INTEGER NOT NULL REFERENCES users(id), product_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,product_id));
CREATE INDEX IF NOT EXISTS stock_alerts_product ON stock_alerts(product_id);
