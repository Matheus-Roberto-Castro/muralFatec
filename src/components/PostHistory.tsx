import { Post } from "@/lib/types";
import { getPosts, deletePost } from "@/lib/store";
import { useState, useEffect } from "react";
import { ArrowLeft, Download, FolderOpen, Trash2 } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface PostHistoryProps {
  onBack: () => void;
}

const PostHistory = ({ onBack }: PostHistoryProps) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [showDownload, setShowDownload] = useState(false);

  const refresh = async () => {
    const all = await getPosts();
    const now = new Date();
    setPosts(
      all.filter((p) => {
        if (p.archived) return true;
        if (!p.expirationDate) return false;
        const expStr = p.expirationTime
          ? `${p.expirationDate}T${p.expirationTime}:00`
          : `${p.expirationDate}T23:59:59`;
        return new Date(expStr).getTime() <= now.getTime();
      })
    );
  };

  useEffect(() => { refresh(); }, []);

  const handleDelete = async (id: string) => {
    await deletePost(id);
    await refresh();
  };

  const downloadCSV = () => {
    const escape = (v: string) => `"${(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
    const header = "Título;Descrição;Data de Criação\n";
    const rows = posts
      .map((p) =>
        [escape(p.title), escape(p.description), escape(new Date(p.createdAt).toLocaleDateString("pt-BR"))].join(";")
      )
      .join("\n");
    // BOM para acentos no Excel
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "postagens.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadPDF = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    doc.setFontSize(16);
    doc.text("Histórico de Postagens", 40, 40);
    doc.setFontSize(10);
    doc.text(`Total: ${posts.length} postagens`, 40, 58);

    autoTable(doc, {
      startY: 75,
      head: [["Título", "Descrição", "Data"]],
      body: posts.map((p) => [
        p.title,
        p.description,
        new Date(p.createdAt).toLocaleDateString("pt-BR"),
      ]),
      styles: { fontSize: 9, cellPadding: 6, overflow: "linebreak" },
      headStyles: { fillColor: [127, 29, 29] },
      columnStyles: {
        0: { cellWidth: 130 },
        1: { cellWidth: "auto" },
        2: { cellWidth: 70 },
      },
      margin: { left: 40, right: 40 },
    });

    doc.save("postagens.pdf");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-[hsl(var(--toolbar-bg))] border-b border-border px-6 py-4 flex items-center gap-4 shadow-lg">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-primary-foreground/70 hover:text-primary-foreground transition-colors text-sm"
        >
          <ArrowLeft size={18} /> Voltar ao mural
        </button>
      </div>
      <div className="bg-secondary h-1" />

      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <FolderOpen className="text-primary" size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'Montserrat, sans-serif' }}>
                Histórico de Postagens
              </h1>
              <p className="text-sm text-muted-foreground">{posts.length} postagens arquivadas</p>
            </div>
          </div>

          <div className="relative">
            <button
              onClick={() => setShowDownload(!showDownload)}
              className="bg-secondary text-secondary-foreground px-4 py-2.5 rounded-xl font-semibold flex items-center gap-2 shadow-sm hover:opacity-90 transition-all"
            >
              <Download size={16} /> Download
            </button>
            {showDownload && (
              <div className="absolute top-full mt-2 right-0 bg-card text-card-foreground rounded-xl shadow-xl overflow-hidden z-10 border border-border min-w-[160px]">
                <button
                  onClick={() => { downloadCSV(); setShowDownload(false); }}
                  className="block w-full px-5 py-3 hover:bg-muted text-left text-sm transition-colors"
                >
                  📄 Baixar CSV
                </button>
                <button
                  onClick={() => { downloadPDF(); setShowDownload(false); }}
                  className="block w-full px-5 py-3 hover:bg-muted text-left text-sm transition-colors"
                >
                  📕 Baixar PDF
                </button>
              </div>
            )}
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <FolderOpen className="text-muted-foreground" size={24} />
            </div>
            <p className="text-muted-foreground text-lg">Nenhuma postagem arquivada.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <div key={post.id} className="bg-card rounded-xl p-5 flex justify-between items-start border border-border shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <h3 className="font-bold text-foreground" style={{ fontFamily: 'Montserrat, sans-serif' }}>
                    {post.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">{post.description}</p>
                  <p className="text-xs text-muted-foreground/60 mt-2">
                    {new Date(post.createdAt).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(post.id)}
                  className="text-destructive hover:bg-destructive/10 p-2 rounded-lg transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PostHistory;
