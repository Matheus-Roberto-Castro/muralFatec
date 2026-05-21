import { useState, useEffect } from "react";
import { addPost, updatePost, uploadFile } from "@/lib/store";
import { Post } from "@/lib/types";
import { ArrowLeft, Plus, X, Upload, Link2, Calendar, Clock, FileText, ImageIcon } from "lucide-react";

interface CreatePostProps {
  onBack: () => void;
  onCreated: () => void;
  editingPost?: Post | null;
}

const CreatePost = ({ onBack, onCreated, editingPost }: CreatePostProps) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | undefined>();
  const [links, setLinks] = useState<{ label: string; url: string }[]>([]);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<{ name: string; url: string }[]>([]);
  const [expirationDate, setExpirationDate] = useState("");
  const [expirationTime, setExpirationTime] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingPost) {
      setTitle(editingPost.title);
      setDescription(editingPost.description);
      setExistingImageUrl(editingPost.imageUrl);
      setLinks(editingPost.links.length > 0 ? [...editingPost.links] : []);
      setExistingAttachments(editingPost.attachments || []);
      setExpirationDate(editingPost.expirationDate || "");
      setExpirationTime(editingPost.expirationTime || "");
    }
  }, [editingPost]);

  const addLink = () => setLinks([...links, { label: "", url: "" }]);
  const removeLink = (idx: number) => setLinks(links.filter((_, i) => i !== idx));
  const updateLink = (idx: number, field: "label" | "url", value: string) => {
    const updated = [...links];
    updated[idx][field] = value;
    setLinks(updated);
  };

  const compressImage = (file: File, maxWidth = 1200, quality = 0.85): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas not supported"));
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (!blob) return reject(new Error("Compression failed"));
              resolve(new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }));
            },
            "image/jpeg",
            quality
          );
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !expirationDate || !expirationTime || submitting) return;
    setSubmitting(true);
    try {
      let imageUrl: string | undefined = existingImageUrl;
      if (imageFile) {
        const compressed = await compressImage(imageFile);
        const url = await uploadFile(compressed, "images");
        if (url) imageUrl = url;
      }

      const newAttachments = await Promise.all(
        attachments.map(async (f) => {
          const url = await uploadFile(f, "attachments");
          return url ? { name: f.name, url } : null;
        })
      );
      const allAttachments = [
        ...existingAttachments,
        ...newAttachments.filter((a): a is { name: string; url: string } => a !== null),
      ];

      const postData = {
        title,
        description,
        imageUrl,
        links: links.filter((l) => l.url.trim()),
        attachments: allAttachments.length > 0 ? allAttachments : undefined,
        expirationDate: expirationDate || undefined,
        expirationTime: expirationTime || undefined,
      };

      if (editingPost) {
        await updatePost(editingPost.id, postData);
      } else {
        await addPost(postData);
      }
      onCreated();
    } catch (err) {
      console.error(err);
      alert("Erro ao salvar postagem. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-[hsl(var(--toolbar-bg))] border-b border-border px-6 py-4 flex items-center gap-4 shadow-lg">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-primary-foreground/70 hover:text-primary-foreground transition-colors text-sm"
        >
          <ArrowLeft size={18} />
          Voltar
        </button>
        <div className="h-5 w-px bg-border/30" />
        <h1 className="text-xl font-bold text-primary-foreground" style={{ fontFamily: 'Montserrat, sans-serif' }}>
          {editingPost ? "Editar Postagem" : "Criar Postagem"}
        </h1>
      </div>

      <div className="bg-secondary h-1" />

      <div className="max-w-2xl mx-auto px-6 py-10">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Título */}
          <div className="bg-card rounded-xl p-6 border border-border shadow-sm space-y-4">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <FileText size={16} className="text-primary" />
                Título <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Digite o título da postagem"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <FileText size={16} className="text-primary" />
                Descrição
              </label>
              <textarea
                className="input-field min-h-[140px] resize-y"
                placeholder="Digite a descrição"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {/* Imagem */}
          <div className="bg-card rounded-xl p-6 border border-border shadow-sm space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ImageIcon size={16} className="text-primary" />
              Imagem
            </label>
            {existingImageUrl && !imageFile && (
              <div className="flex items-center gap-2 mb-2">
                <img src={existingImageUrl} alt="Imagem atual" className="h-16 w-16 object-cover rounded-lg border border-border" />
                <span className="text-xs text-muted-foreground">Imagem atual</span>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              className="block w-full text-sm text-muted-foreground
                         file:mr-4 file:py-2.5 file:px-5 file:rounded-lg
                         file:border-0 file:bg-primary file:text-primary-foreground
                         file:font-semibold file:cursor-pointer file:transition-opacity
                         file:hover:opacity-90 cursor-pointer"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
            {imageFile && (
              <p className="text-xs text-primary mt-1">✓ {imageFile.name}</p>
            )}
          </div>

          {/* Links */}
          <div className="bg-card rounded-xl p-6 border border-border shadow-sm space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Link2 size={16} className="text-primary" />
              Links
            </label>
            {links.map((link, idx) => (
              <div key={idx} className="flex gap-2 items-center animate-in fade-in slide-in-from-top-2 duration-200">
                <input
                  type="text"
                  className="input-field flex-1"
                  placeholder="Rótulo"
                  value={link.label}
                  onChange={(e) => updateLink(idx, "label", e.target.value)}
                />
                <input
                  type="url"
                  className="input-field flex-1"
                  placeholder="https://..."
                  value={link.url}
                  onChange={(e) => updateLink(idx, "url", e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeLink(idx)}
                  className="p-2 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addLink}
              className="btn-secondary text-sm flex items-center gap-2 !py-2.5"
            >
              <Plus size={16} /> Adicionar link
            </button>
          </div>

          {/* Arquivos anexos */}
          <div className="bg-card rounded-xl p-6 border border-border shadow-sm space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Upload size={16} className="text-primary" />
              Arquivos anexos
            </label>
            {existingAttachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {existingAttachments.map((f, i) => (
                  <span key={i} className="text-xs bg-muted text-foreground px-3 py-1.5 rounded-lg flex items-center gap-1">
                    {f.name}
                    <button type="button" onClick={() => setExistingAttachments(existingAttachments.filter((_, idx) => idx !== i))} className="text-destructive hover:opacity-70">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <input
              type="file"
              multiple
              className="block w-full text-sm text-muted-foreground
                         file:mr-4 file:py-2.5 file:px-5 file:rounded-lg
                         file:border-0 file:bg-primary file:text-primary-foreground
                         file:font-semibold file:cursor-pointer file:transition-opacity
                         file:hover:opacity-90 cursor-pointer"
              onChange={(e) => setAttachments(Array.from(e.target.files || []))}
            />
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-1">
                {attachments.map((f, i) => (
                  <span key={i} className="text-xs bg-muted text-foreground px-3 py-1.5 rounded-lg">
                    {f.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Data e Hora de Expiração */}
          <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Calendar size={16} className="text-primary" />
                  Data de Expiração <span className="text-destructive">*</span>
                </label>
                <input
                  type="date"
                  className="input-field"
                  value={expirationDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Clock size={16} className="text-primary" />
                  Hora de Expiração <span className="text-destructive">*</span>
                </label>
                <input
                  type="time"
                  className="input-field"
                  value={expirationTime}
                  onChange={(e) => setExpirationTime(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary text-primary-foreground py-4 rounded-xl font-bold text-lg
                       hover:opacity-90 transition-all active:scale-[0.99]
                       shadow-[0_4px_20px_hsl(var(--primary)/0.3)] disabled:opacity-60"
          >
            {submitting ? "Salvando..." : editingPost ? "Salvar Alterações" : "Salvar Postagem"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
