CREATE TABLE requests (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, created INTEGER NOT NULL,
  fullname TEXT NOT NULL, phone TEXT NOT NULL, details TEXT NOT NULL, status TEXT NOT NULL,
  reply TEXT NOT NULL DEFAULT '', coupon TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE INDEX customer_requests ON requests(owner,created);
--> statement-breakpoint
CREATE TABLE coupons(code TEXT PRIMARY KEY, benefit TEXT NOT NULL, end_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE uploads(id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL, created INTEGER NOT NULL, ref TEXT);
--> statement-breakpoint
CREATE INDEX customer_files ON uploads(owner,created);
--> statement-breakpoint
CREATE TABLE saved(owner TEXT PRIMARY KEY, favorites TEXT NOT NULL);