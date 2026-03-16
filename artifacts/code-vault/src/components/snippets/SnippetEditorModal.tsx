import { useEffect, useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/app-store";
import { useGetSnippet, useCreateSnippet, useUpdateSnippet, useGetCollections } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { AVAILABLE_LANGUAGES, EXTENSION_MAP } from "@/lib/constants";
import { X, UploadCloud, Loader2 } from "lucide-react";

export function SnippetEditorModal() {
  const { isEditorOpen, setIsEditorOpen, editingSnippetId } = useAppStore();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: snippet, isLoading: isLoadingSnippet } = useGetSnippet(editingSnippetId!, {
    query: { enabled: !!editingSnippetId }
  });
  const { data: collections } = useGetCollections();

  const createMut = useCreateSnippet({ mutation: { onSuccess: handleSuccess }});
  const updateMut = useUpdateSnippet({ mutation: { onSuccess: handleSuccess }});

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    language: "javascript",
    code: "",
    collectionId: "none",
    tags: [] as string[],
  });
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    if (isEditorOpen && snippet && editingSnippetId) {
      setFormData({
        title: snippet.title,
        description: snippet.description || "",
        language: snippet.language,
        code: snippet.code,
        collectionId: snippet.collectionId?.toString() || "none",
        tags: snippet.tags || [],
      });
    } else if (isEditorOpen && !editingSnippetId) {
      setFormData({ title: "", description: "", language: "javascript", code: "", collectionId: "none", tags: [] });
    }
  }, [isEditorOpen, snippet, editingSnippetId]);

  function handleSuccess() {
    queryClient.invalidateQueries({ queryKey: ["/api/snippets"] });
    queryClient.invalidateQueries({ queryKey: ["/api/snippets/stats"] });
    toast({ title: editingSnippetId ? "Snippet updated" : "Snippet created" });
    setIsEditorOpen(false);
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      collectionId: formData.collectionId === "none" ? null : parseInt(formData.collectionId),
    };

    if (editingSnippetId) {
      updateMut.mutate({ id: editingSnippetId, data: payload });
    } else {
      createMut.mutate({ data: payload });
    }
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!formData.tags.includes(tagInput.trim())) {
        setFormData(p => ({ ...p, tags: [...p.tags, tagInput.trim().toLowerCase()] }));
      }
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(p => ({ ...p, tags: p.tags.filter(t => t !== tagToRemove) }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const detectedLang = EXTENSION_MAP[ext] || 'plaintext';
      
      setFormData(p => ({
        ...p,
        title: p.title || file.name.split('.')[0],
        code: content,
        language: detectedLang
      }));
      toast({ title: "File loaded", description: `Detected language: ${detectedLang}` });
    };
    reader.readAsText(file);
  };

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingSnippetId ? "Edit Snippet" : "Create New Snippet"}</DialogTitle>
        </DialogHeader>

        {isLoadingSnippet ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-foreground">Title *</label>
                  <input required type="text" className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all" value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))} placeholder="e.g. JWT Auth Middleware" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-foreground">Description</label>
                  <textarea className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none" rows={3} value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} placeholder="Briefly describe what this snippet does..." />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5 text-foreground">Language *</label>
                    <select required className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all" value={formData.language} onChange={e => setFormData(p => ({ ...p, language: e.target.value }))}>
                      {AVAILABLE_LANGUAGES.map(lang => (
                        <option key={lang} value={lang}>{lang.charAt(0).toUpperCase() + lang.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5 text-foreground">Collection</label>
                    <select className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all" value={formData.collectionId} onChange={e => setFormData(p => ({ ...p, collectionId: e.target.value }))}>
                      <option value="none">No Collection</option>
                      {collections?.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-foreground">Tags</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.tags.map(tag => (
                      <span key={tag} className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary text-xs font-medium rounded-md">
                        #{tag}
                        <button type="button" onClick={() => removeTag(tag)} className="hover:text-destructive"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                  <input type="text" className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all" placeholder="Add tag and press Enter" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={handleAddTag} />
                </div>
              </div>

              <div className="flex flex-col h-full">
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-sm font-medium text-foreground">Code *</label>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="text-xs text-primary hover:underline flex items-center gap-1">
                    <UploadCloud className="w-3.5 h-3.5" /> Upload File
                  </button>
                  <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
                </div>
                <textarea required className="flex-1 w-full p-4 bg-[#1e1e1e] text-[#d4d4d4] font-mono text-sm rounded-lg border border-border focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none shadow-inner" value={formData.code} onChange={e => setFormData(p => ({ ...p, code: e.target.value }))} placeholder="// Paste your code here..." style={{ minHeight: '300px' }} spellCheck={false} />
              </div>
            </div>

            <DialogFooter className="mt-6 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditorOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isPending} className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary text-white shadow-lg shadow-primary/20">
                {isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                {editingSnippetId ? "Save Changes" : "Create Snippet"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
