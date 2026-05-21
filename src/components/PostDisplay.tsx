import { Post } from "@/lib/types";
import { LayoutMode } from "@/lib/types";
import { ChevronLeft, ChevronRight, ExternalLink, Pencil, Trash2, Paperclip } from "lucide-react";
import { useState } from "react";

interface PostDisplayProps {
  posts: Post[];
  layout: LayoutMode;
  isAdmin: boolean;
  onEdit?: (post: Post) => void;
  onDelete?: (id: string) => void;
}

const PostDisplay = ({ posts, layout, isAdmin, onEdit, onDelete }: PostDisplayProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (posts.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
          <Paperclip className="text-muted-foreground" size={24} />
        </div>
        <p className="text-muted-foreground text-lg font-medium">
          Nenhuma postagem disponível no momento.
        </p>
        <p className="text-muted-foreground/60 text-sm mt-1">
          As vagas aparecerão aqui quando forem publicadas.
        </p>
      </div>
    );
  }

  const prev = () => setCurrentIndex((i) => (i === 0 ? posts.length - 1 : i - 1));
  const next = () => setCurrentIndex((i) => (i === posts.length - 1 ? 0 : i + 1));

  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return url;
    }
  };

  const getLinkPreviewImage = (url: string) =>
    `https://s.wordpress.com/mshots/v1/${encodeURIComponent(url)}?w=1200`;

  const PostCard = ({ post }: { post: Post }) => {
    const mainLink = post.links.length > 0 ? post.links[0] : null;
    const [imageError, setImageError] = useState(false);
    const previewImage = !imageError
      ? (post.imageUrl || (mainLink ? getLinkPreviewImage(mainLink.url) : undefined))
      : undefined;

    return (
      <div className="bg-card rounded-xl overflow-hidden shadow-md border border-border hover:shadow-lg transition-shadow group">
        {/* Header: Title + admin menu */}
        <div className="p-4 pb-2 flex items-start justify-between">
          <h3 className="text-base font-bold text-card-foreground line-clamp-2 flex-1" style={{ fontFamily: 'Montserrat, sans-serif' }}>
            {post.title}
          </h3>
          {isAdmin && (
            <div className="flex items-center gap-1 ml-2 shrink-0">
              {onEdit && (
                <button onClick={() => onEdit(post)} className="p-1.5 rounded-lg hover:bg-muted transition-colors" title="Editar">
                  <Pencil size={15} className="text-muted-foreground" />
                </button>
              )}
              {onDelete && (
                <button onClick={() => onDelete(post.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors" title="Excluir">
                  <Trash2 size={15} className="text-destructive" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Link preview - clickable image */}
        {mainLink && (
          <a href={mainLink.url} target="_blank" rel="noopener noreferrer" className="block mx-4 rounded-lg overflow-hidden border border-border hover:border-primary/30 transition-colors cursor-pointer">
            {previewImage ? (
              <img
                src={previewImage}
                alt={post.title}
                className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="w-full h-32 bg-muted flex items-center justify-center">
                <ExternalLink size={32} className="text-muted-foreground/40" />
              </div>
            )}
            <div className="bg-muted/50 px-3 py-2 flex items-center gap-2 border-t border-border">
              <ExternalLink size={14} className="text-muted-foreground shrink-0" />
              <span className="text-xs text-muted-foreground truncate">{getDomain(mainLink.url)}</span>
            </div>
          </a>
        )}

        {/* Image without link */}
        {!mainLink && post.imageUrl && (
          <div className="mx-4 rounded-lg overflow-hidden border border-border">
            <img src={post.imageUrl} alt={post.title} className="w-full h-44 object-cover" />
          </div>
        )}

        {/* Description */}
        <div className="px-4 pt-3 pb-2">
          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {post.description}
          </p>
        </div>

        {/* Additional links */}
        {post.links.length > 1 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {post.links.slice(1).map((link, i) => (
              <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary text-xs font-medium hover:underline">
                <ExternalLink size={12} />
                <span className="truncate max-w-[180px]">{link.label || getDomain(link.url)}</span>
              </a>
            ))}
          </div>
        )}

        {/* Footer: expiration */}
        {post.expirationDate && (
          <div className="px-4 pb-4 pt-1">
            <p className="text-xs text-muted-foreground">
              Expira em: {new Date(post.expirationDate).toLocaleDateString("pt-BR")}
              {post.expirationTime && ` às ${post.expirationTime}`}
            </p>
          </div>
        )}

        {!post.expirationDate && <div className="pb-2" />}
      </div>
    );
  };

  if (layout === "carousel") {
    const post = posts[currentIndex];
    return (
      <div className="relative flex items-center justify-center px-16">
        <button
          onClick={prev}
          className="absolute left-0 z-10 bg-card border border-border rounded-full p-2.5 hover:bg-muted shadow-md transition-colors"
        >
          <ChevronLeft size={24} className="text-foreground" />
        </button>
        <div className="w-full max-w-lg">
          <PostCard post={post} />
          <div className="flex justify-center gap-1.5 mt-4">
            {posts.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`w-2.5 h-2.5 rounded-full transition-colors ${
                  i === currentIndex ? "bg-primary" : "bg-border"
                }`}
              />
            ))}
          </div>
        </div>
        <button
          onClick={next}
          className="absolute right-0 z-10 bg-card border border-border rounded-full p-2.5 hover:bg-muted shadow-md transition-colors"
        >
          <ChevronRight size={24} className="text-foreground" />
        </button>
      </div>
    );
  }

  if (layout === "grid") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    );
  }

  // list
  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
};

export default PostDisplay;
