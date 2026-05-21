import { supabase } from "@/integrations/supabase/client";
import { Post } from "./types";

type DbPost = {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  links: unknown;
  attachments: unknown;
  expiration_date: string | null;
  expiration_time: string | null;
  archived: boolean;
  created_at: string;
};

const fromDb = (p: DbPost): Post => ({
  id: p.id,
  title: p.title,
  description: p.description,
  imageUrl: p.image_url || undefined,
  links: (Array.isArray(p.links) ? p.links : []) as { label: string; url: string }[],
  attachments: Array.isArray(p.attachments) && p.attachments.length > 0
    ? (p.attachments as { name: string; url: string }[])
    : undefined,
  expirationDate: p.expiration_date || undefined,
  expirationTime: p.expiration_time ? p.expiration_time.substring(0, 5) : undefined,
  createdAt: p.created_at,
  archived: p.archived,
});

export async function getPosts(): Promise<Post[]> {
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getPosts error:", error);
    return [];
  }
  return (data as unknown as DbPost[]).map(fromDb);
}

export async function addPost(post: Omit<Post, "id" | "createdAt" | "archived">): Promise<Post | null> {
  const { data, error } = await supabase
    .from("posts")
    .insert({
      title: post.title,
      description: post.description,
      image_url: post.imageUrl ?? null,
      links: post.links ?? [],
      attachments: post.attachments ?? [],
      expiration_date: post.expirationDate ?? null,
      expiration_time: post.expirationTime ?? null,
    })
    .select()
    .single();
  if (error) {
    console.error("addPost error:", error);
    return null;
  }
  return fromDb(data as unknown as DbPost);
}

export async function updatePost(id: string, post: Partial<Omit<Post, "id" | "createdAt">>) {
  const update: Record<string, any> = {};
  if (post.title !== undefined) update.title = post.title;
  if (post.description !== undefined) update.description = post.description;
  if (post.imageUrl !== undefined) update.image_url = post.imageUrl ?? null;
  if (post.links !== undefined) update.links = post.links;
  if (post.attachments !== undefined) update.attachments = post.attachments ?? [];
  if (post.expirationDate !== undefined) update.expiration_date = post.expirationDate ?? null;
  if (post.expirationTime !== undefined) update.expiration_time = post.expirationTime ?? null;
  if (post.archived !== undefined) update.archived = post.archived;

  const { error } = await supabase.from("posts").update(update as never).eq("id", id);
  if (error) console.error("updatePost error:", error);
}

export async function archivePost(id: string) {
  await updatePost(id, { archived: true });
}

export async function deletePost(id: string) {
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) console.error("deletePost error:", error);
}

export async function uploadFile(file: File, folder: "images" | "attachments"): Promise<string | null> {
  const ext = file.name.split(".").pop() || "bin";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("post-files").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) {
    console.error("uploadFile error:", error);
    return null;
  }
  const { data } = supabase.storage.from("post-files").getPublicUrl(path);
  return data.publicUrl;
}

export async function login(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function logout() {
  await supabase.auth.signOut();
}

export async function isAuthenticated(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}
