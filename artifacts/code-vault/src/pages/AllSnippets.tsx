import { useGetSnippets } from "@workspace/api-client-react";
import { useAppStore } from "@/store/app-store";
import { SnippetCard } from "@/components/snippets/SnippetCard";
import { Loader2, SearchX } from "lucide-react";

export default function AllSnippets() {
  const { filters } = useAppStore();
  const { data: snippets, isLoading, isError } = useGetSnippets(filters);

  return (
    <div className="animate-in fade-in duration-300 h-full flex flex-col">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">
          {filters.favorites_only ? "Favorites" : "All Snippets"}
        </h1>
        {filters.search && (
          <p className="text-sm text-muted-foreground mt-1">
            Showing results for <span className="font-medium text-foreground">"{filters.search}"</span>
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="flex-1 flex items-center justify-center text-destructive">
          Failed to load snippets.
        </div>
      ) : snippets?.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12">
          <SearchX className="w-16 h-16 text-muted-foreground/30 mb-4" />
          <h3 className="text-xl font-semibold text-foreground">No snippets found</h3>
          <p className="text-muted-foreground mt-2 max-w-md text-center">
            Try adjusting your search or filters to find what you're looking for.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-12">
          {snippets?.map(snippet => (
            <SnippetCard key={snippet.id} snippet={snippet} />
          ))}
        </div>
      )}
    </div>
  );
}
