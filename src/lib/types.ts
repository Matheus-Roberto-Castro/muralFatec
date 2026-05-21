export interface Post {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  links: { label: string; url: string }[];
  attachments?: { name: string; url: string }[];
  expirationDate?: string;
  expirationTime?: string;
  createdAt: string;
  archived: boolean;
}

export type LayoutMode = "carousel" | "grid" | "list";
