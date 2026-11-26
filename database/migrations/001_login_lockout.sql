-- Tracks failed logins so an account can be locked after too many wrong passwords.
-- The backend runs every file in this folder when it starts, so each one must be safe to run more than once.

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS failed_login_attempts integer DEFAULT 0 NOT NULL;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS locked_at timestamp with time zone;
