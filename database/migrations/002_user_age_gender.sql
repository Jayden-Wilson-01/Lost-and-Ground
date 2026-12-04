-- Adds age and gender, collected on the sign up page.
-- Both are nullable because accounts created before this change don't have them; the API requires them for new signups.
-- The backend runs every file in this folder when it starts, so each one must be safe to run more than once.

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS age smallint
    CONSTRAINT users_age_check CHECK (age BETWEEN 13 AND 120);

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS gender character varying(20)
    CONSTRAINT users_gender_check CHECK (gender IN ('female', 'male', 'non_binary', 'other', 'prefer_not_to_say'));
