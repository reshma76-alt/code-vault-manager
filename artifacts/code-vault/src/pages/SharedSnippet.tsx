import { useRoute } from "wouter";
import { useGetSharedSnippet } from "@workspace/api-client-react";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Code2, Copy, CopyCheck, Loader2 } from "lucide-react";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { LANGUAGE_COLORS } from "@/lib/constants";

export default function SharedSnippet() {
  const [, params] = useRoute("/shared/:token");
  const { data: snippet, isLoading, isError } = useGetSharedSnippet(params?.token || "");
  const [isCopied, setIsCopied] = useState(false);

  if (isLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (isError || !snippet) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-2xl font-bold text-foreground mb-2">Snippet not found</h1>
        <p className="text-muted-foreground">The share link may be invalid or expired.</p>
      </div>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet.code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const langStyle = LANGUAGE_COLORS[snippet.language] || LANGUAGE_COLORS.default;

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-8 opacity-70">
           <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
             <Code2 className="w-5 h-5 text-primary" />
           </div>
           <span className="font-bold tracking-tight">Code Vault Shared Snippet</span>
        </div>

        <div className="bg-card rounded-2xl shadow-xl border border-border overflow-hidden">
           <div className="p-6 border-b border-border/50">
             <div className="flex items-start justify-between gap-4">
               <div>
                 <h1 className="text-2xl font-bold mb-2">{snippet.title}</h1>
                 {snippet.description && <p className="text-muted-foreground mb-3">{snippet.description}</p>}
                 <div className="flex items-center gap-3 flex-wrap">
                   <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${langStyle}`}>
                      {snippet.language}
                   </span>
                   <span className="text-xs text-muted-foreground">
                     Updated {formatDistanceToNow(new Date(snippet.updatedAt), { addSuffix: true })}
                   </span>
                 </div>
               </div>
               <button 
                 onClick={handleCopy}
                 className="flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary/80 text-secondary-foreground rounded-lg transition-colors font-medium text-sm shrink-0"
               >
                 {isCopied ? <CopyCheck className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                 {isCopied ? "Copied" : "Copy Code"}
               </button>
             </div>
           </div>

           <div className="bg-[#1e1e1e]">
              <SyntaxHighlighter
                language={snippet.language === 'plaintext' ? 'text' : snippet.language}
                style={vscDarkPlus}
                customStyle={{ margin: 0, padding: '1.5rem', background: 'transparent', fontSize: '0.9rem', lineHeight: '1.6' }}
                showLineNumbers
              >
                {snippet.code}
              </SyntaxHighlighter>
           </div>
        </div>
      </div>
    </div>
  );
}
