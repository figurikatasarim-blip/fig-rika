CREATE TABLE members (
  owner TEXT PRIMARY KEY NOT NULL,
  display_name TEXT NOT NULL DEFAULT '' CHECK(length(display_name) <= 80),
  created INTEGER NOT NULL,
  notice_version TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE otp_challenges (
  ticket TEXT PRIMARY KEY NOT NULL,
  address_key TEXT NOT NULL UNIQUE,
  method_id TEXT NOT NULL,
  provider_uid TEXT NOT NULL,
  deadline INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  remember INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX otp_expired ON otp_challenges(deadline);
--> statement-breakpoint
CREATE TABLE auth_limits (
  scope TEXT PRIMARY KEY NOT NULL,
  expires INTEGER NOT NULL,
  hits INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX rate_expired ON auth_limits(expires);