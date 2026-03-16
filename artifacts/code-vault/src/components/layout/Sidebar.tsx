import { Link, useLocation } from "wouter";
import { LayoutDashboard, Code2, Star, Tag, Folder, Download, Upload, Loader2 } from "lucide-react";
import { useGetCollections, useGetTags, useGetSnippetStats, useExportSnippets, useImportSnippets } from "@workspace/api-client-react";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";

export function Sidebar() {
  const [location, navigate] = useLocation();
  const { filters, setFilters, resetFilters } = useAppStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: stats } = useGetSnippetStats();
  const { data: collections, isLoading: loadingCollections } = useGetCollections();
  const { data: tags, isLoading: loadingTags } = useGetTags();
  
  const { refetch: exportData } = useExportSnippets({ query: { enabled: false } });
  const importMutation = useImportSnippets({
    mutation: {
      onSuccess: (res) => {
        toast({ title: "Import Successful", description: `Imported ${res.imported} snippets.` });
        queryClient.invalidateQueries({ queryKey: ["/api/snippets"] });
        queryClient.invalidateQueries({ queryKey: ["/api/snippets/stats"] });
      },
      onError: () => toast({ title: "Import Failed", variant: "destructive" })
    }
  });

  const isActive = (path: string) => location === path;

  const handleExport = async () => {
    try {
      const result = await exportData();
      if (!result.data) return;
      const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `code-vault-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      toast({ title: "Exported successfully" });
    } catch (e) {
      toast({ title: "Export failed", variant: "destructive" });
    }
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.snippets && Array.isArray(json.snippets)) {
          importMutation.mutate({ data: { snippets: json.snippets } });
        } else {
          toast({ title: "Invalid file format", variant: "destructive" });
        }
      } catch (err) {
        toast({ title: "Failed to parse JSON", variant: "destructive" });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <aside className="w-64 bg-card border-r border-border h-screen flex flex-col hidden md:flex shrink-0">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-blue-500 flex items-center justify-center shadow-lg shadow-primary/20">
          <Code2 className="w-5 h-5 text-white" />
        </div>
        <h1 className="font-bold text-xl tracking-tight text-foreground">Code Vault</h1>
      </div>

      <div className="px-4 pb-2">
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">Menu</div>
        <nav className="space-y-1">
          <Link href="/" onClick={resetFilters}>
            <div className={cn(
              "flex items-center justify-between px-3 py-2 rounded-xl transition-all duration-200 cursor-pointer",
              isActive("/") ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}>
              <div className="flex items-center gap-3">
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </div>
            </div>
          </Link>
          <Link href="/snippets" onClick={resetFilters}>
            <div className={cn(
              "flex items-center justify-between px-3 py-2 rounded-xl transition-all duration-200 cursor-pointer",
              isActive("/snippets") && !filters.favorites_only ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}>
              <div className="flex items-center gap-3">
                <Code2 className="w-4 h-4" />
                <span>All Snippets</span>
              </div>
              {stats?.totalSnippets !== undefined && (
                <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{stats.totalSnippets}</span>
              )}
            </div>
          </Link>
          <Link href="/snippets" onClick={() => { resetFilters(); setFilters({ favorites_only: true }); }}>
            <div className={cn(
              "flex items-center justify-between px-3 py-2 rounded-xl transition-all duration-200 cursor-pointer",
              isActive("/snippets") && filters.favorites_only ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}>
              <div className="flex items-center gap-3">
                <Star className="w-4 h-4" />
                <span>Favorites</span>
              </div>
              {stats?.favoriteCount !== undefined && (
                <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{stats.favoriteCount}</span>
              )}
            </div>
          </Link>
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-thin">
        {/* Collections */}
        <div>
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2 flex items-center gap-2">
            <Folder className="w-3.5 h-3.5" /> Collections
          </div>
          {loadingCollections ? (
            <div className="flex justify-center p-4"><Loader2 className="w-4 h-4 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="space-y-1">
              {collections?.map(c => (
                <button
                  key={c.id}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-1.5 text-sm rounded-lg transition-all cursor-pointer text-left",
                    filters.collection_id === c.id ? "bg-secondary text-foreground font-medium" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                  onClick={() => { resetFilters(); setFilters({ collection_id: c.id }); navigate("/snippets"); }}
                >
                  <div className="flex items-center gap-2 truncate">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.color || '#8b5cf6' }} />
                    <span className="truncate">{c.name}</span>
                  </div>
                  <span className="text-xs opacity-50 shrink-0">{c.snippetCount}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tags */}
        <div>
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2 flex items-center gap-2">
            <Tag className="w-3.5 h-3.5" /> Tags
          </div>
          {loadingTags ? (
             <div className="flex justify-center p-4"><Loader2 className="w-4 h-4 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="flex flex-wrap gap-1.5 px-2">
              {tags?.map(t => (
                <button
                  key={t.id}
                  className={cn(
                    "flex items-center gap-1 text-xs px-2.5 py-1 rounded-md transition-all cursor-pointer border",
                    filters.tag === t.name ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  )}
                  onClick={() => { resetFilters(); setFilters({ tag: t.name }); navigate("/snippets"); }}
                >
                  #{t.name}
                  <span className={cn(
                    "text-[10px] font-semibold px-1 rounded",
                    filters.tag === t.name ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                  )}>{t.snippetCount}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-border bg-card/50">
        <div className="grid grid-cols-2 gap-2">
          <button onClick={handleExport} className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground bg-secondary/50 hover:bg-secondary hover:text-foreground rounded-lg transition-colors">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
          <button disabled={importMutation.isPending} onClick={handleImportClick} className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground bg-secondary/50 hover:bg-secondary hover:text-foreground rounded-lg transition-colors">
            {importMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} Import
          </button>
        </div>
        <input type="file" accept=".json" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
      </div>
    </aside>
  );
}
