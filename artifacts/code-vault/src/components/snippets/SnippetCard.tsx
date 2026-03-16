import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Copy, Edit2, Trash2, Download, CopyCheck, Star, Share2, History, CopyIcon } from "lucide-react";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useTheme } from "../theme-provider";
import { useToast } from "@/hooks/use-toast";
import { 
  Snippet, 
  useDeleteSnippet, 
  useDuplicateSnippet, 
  useToggleFavorite,
  useGetShareLink
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { LANGUAGE_COLORS, EXTENSION_MAP } from "@/lib/constants";
import { useAppStore } from "@/store/app-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function SnippetCard({ snippet }: { snippet: Snippet }) {
  const { theme } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { openEditor } = useAppStore();
  
  const [isCopied, setIsCopied] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showVersions, setShowVersions] = useState(false);

  const langStyle = LANGUAGE_COLORS[snippet.language] || LANGUAGE_COLORS.default;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/snippets"] });
    queryClient.invalidateQueries({ queryKey: ["/api/snippets/stats"] });
  };

  const deleteMut = useDeleteSnippet({ mutation: { onSuccess: () => { invalidate(); toast({ title: "Snippet deleted" }); setShowDeleteConfirm(false); } }});
  const dupMut = useDuplicateSnippet({ mutation: { onSuccess: () => { invalidate(); toast({ title: "Snippet duplicated" }); } }});
  const favMut = useToggleFavorite({ mutation: { onSuccess: () => { invalidate(); } }});
  
  const { refetch: getShare } = useGetShareLink(snippet.id, { query: { enabled: false } });

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet.code);
    setIsCopied(true);
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([snippet.code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const ext = Object.keys(EXTENSION_MAP).find(key => EXTENSION_MAP[key] === snippet.language) || 'txt';
    a.download = `${snippet.title.replace(/\s+/g, '-').toLowerCase()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const res = await getShare();
    if (res.data) {
      navigator.clipboard.writeText(res.data.shareUrl);
      toast({ title: "Share link copied to clipboard!" });
    }
  };

  return (
    <>
      <div className="bg-card rounded-2xl border border-border shadow-sm hover:shadow-xl hover:border-primary/30 transition-all duration-300 flex flex-col overflow-hidden group">
        
        {/* Card Header */}
        <div className="p-4 border-b border-border/50 flex justify-between items-start gap-4 bg-secondary/20">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <h3 className="font-bold text-foreground text-lg truncate" title={snippet.title}>{snippet.title}</h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${langStyle}`}>
                {snippet.language}
              </span>
              {snippet.collectionName && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border truncate max-w-[120px]">
                  {snippet.collectionName}
                </span>
              )}
            </div>
            {snippet.description && (
              <p className="text-sm text-muted-foreground line-clamp-1">{snippet.description}</p>
            )}
            
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {snippet.tags.map(t => (
                <span key={t} className="text-xs text-muted-foreground hover:text-primary cursor-pointer">#{t}</span>
              ))}
            </div>
          </div>
          
          <div className="flex items-center gap-1 shrink-0">
            <button 
              onClick={() => favMut.mutate({ id: snippet.id })}
              className={`p-2 rounded-lg transition-colors ${snippet.isFavorite ? 'text-yellow-500 bg-yellow-500/10' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
              title={snippet.isFavorite ? "Unfavorite" : "Favorite"}
            >
              <Star className="w-4 h-4" fill={snippet.isFavorite ? "currentColor" : "none"} />
            </button>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => openEditor(snippet.id)} className="p-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-primary transition-colors" title="Edit">
                <Edit2 className="w-4 h-4" />
              </button>
              <button onClick={() => setShowDeleteConfirm(true)} className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors" title="Delete">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Code Preview */}
        <div className="relative flex-1 bg-[#1e1e1e] group/code">
          <div className="absolute top-2 right-2 flex items-center gap-1 z-10 opacity-0 group-hover/code:opacity-100 transition-opacity">
             <button onClick={handleShare} className="p-1.5 bg-black/50 hover:bg-black/80 text-white rounded-md backdrop-blur-sm transition-all" title="Share">
              <Share2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={handleDownload} className="p-1.5 bg-black/50 hover:bg-black/80 text-white rounded-md backdrop-blur-sm transition-all" title="Download">
              <Download className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => dupMut.mutate({ id: snippet.id })} className="p-1.5 bg-black/50 hover:bg-black/80 text-white rounded-md backdrop-blur-sm transition-all" title="Duplicate">
              <CopyIcon className="w-3.5 h-3.5" />
            </button>
            <button onClick={handleCopy} className="p-1.5 bg-black/50 hover:bg-black/80 text-white rounded-md backdrop-blur-sm transition-all flex items-center gap-1.5" title="Copy Code">
              {isCopied ? <CopyCheck className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          
          <div className="h-[200px] overflow-hidden text-sm relative">
            {/* Gradient overlay to indicate scrollable content */}
            <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-[#1e1e1e] to-transparent z-0 pointer-events-none" />
            
            <SyntaxHighlighter
              language={snippet.language === 'plaintext' ? 'text' : snippet.language}
              style={vscDarkPlus}
              customStyle={{ margin: 0, padding: '1rem', background: 'transparent', height: '100%', fontSize: '0.875rem' }}
              wrapLines={true}
            >
              {snippet.code}
            </SyntaxHighlighter>
          </div>
        </div>

        {/* Card Footer */}
        <div className="px-4 py-3 bg-secondary/10 border-t border-border/50 flex justify-between items-center text-xs text-muted-foreground">
          <span>{formatDistanceToNow(new Date(snippet.updatedAt), { addSuffix: true })}</span>
          <button 
            onClick={() => setShowVersions(true)}
            className="flex items-center gap-1 hover:text-primary transition-colors"
          >
            <History className="w-3.5 h-3.5" /> Versions
          </button>
        </div>
      </div>

      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Snippet</DialogTitle>
          </DialogHeader>
          <p className="py-4 text-muted-foreground">Are you sure you want to delete "{snippet.title}"? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteMut.mutate({ id: snippet.id })} disabled={deleteMut.isPending}>
              {deleteMut.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
