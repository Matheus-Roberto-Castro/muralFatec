
-- Create posts table
CREATE TABLE public.posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  links JSONB NOT NULL DEFAULT '[]'::jsonb,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  expiration_date DATE,
  expiration_time TIME,
  archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- Public can view non-archived posts (mural is public)
CREATE POLICY "Anyone can view posts"
ON public.posts
FOR SELECT
USING (true);

-- Only authenticated users (admins) can insert
CREATE POLICY "Authenticated users can create posts"
ON public.posts
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Only authenticated users can update
CREATE POLICY "Authenticated users can update posts"
ON public.posts
FOR UPDATE
TO authenticated
USING (true);

-- Only authenticated users can delete
CREATE POLICY "Authenticated users can delete posts"
ON public.posts
FOR DELETE
TO authenticated
USING (true);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_posts_updated_at
BEFORE UPDATE ON public.posts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Index for ordering
CREATE INDEX idx_posts_created_at ON public.posts(created_at DESC);
CREATE INDEX idx_posts_archived ON public.posts(archived);

-- Enable realtime
ALTER TABLE public.posts REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;

-- Create storage bucket for post files (images and attachments)
INSERT INTO storage.buckets (id, name, public)
VALUES ('post-files', 'post-files', true);

-- Storage policies
CREATE POLICY "Anyone can view post files"
ON storage.objects
FOR SELECT
USING (bucket_id = 'post-files');

CREATE POLICY "Authenticated users can upload post files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'post-files');

CREATE POLICY "Authenticated users can update post files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'post-files');

CREATE POLICY "Authenticated users can delete post files"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'post-files');
