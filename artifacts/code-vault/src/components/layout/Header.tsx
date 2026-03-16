import { Search, Plus, Moon, Sun, FilterX } from "lucide-react";
import { useTheme } from "../theme-provider";
import { useAppStore } from "@/store/app-store";
import { AVAILABLE_LANGUAGES } from "@/lib/constants";
import { useLocation } from "wouter";

export function Header() {
  const { theme, setTheme } = useTheme();
  const { filters, setFilters, resetFilters, openEditor } = useAppStore();
  const [, setLocation] = useLocation();

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ search: e.target.value });
    setLocation("/snippets");
  };

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters({ language: e.target.value || undefined });
    setLocation("/snippets");
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters({ sort: e.target.value as any });
  };

  return (
    <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0 z-10 sticky top-0">
      <div className="flex-1 flex items-center gap-4">
        {/* Search */}
        <div className="relative max-w-md w-full group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2.5 border border-border rounded-xl leading-5 bg-secondary/50 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary focus:bg-background transition-all sm:text-sm"
            placeholder="Search snippets, code, tags..."
            value={filters.search || ""}
            onChange={handleSearch}
          />
        </div>

        {/* Filters */}
        <div className="hidden lg:flex items-center gap-2">
          <select 
            className="bg-secondary/50 border border-border text-foreground text-sm rounded-lg focus:ring-primary focus:border-primary block p-2.5 transition-colors focus:bg-background"
            value={filters.language || ""}
            onChange={handleLanguageChange}
          >
            <option value="">All Languages</option>
            {AVAILABLE_LANGUAGES.map(lang => (
              <option key={lang} value={lang}>{lang.charAt(0).toUpperCase() + lang.slice(1)}</option>
            ))}
          </select>

          <select 
            className="bg-secondary/50 border border-border text-foreground text-sm rounded-lg focus:ring-primary focus:border-primary block p-2.5 transition-colors focus:bg-background"
            value={filters.sort || "newest"}
            onChange={handleSortChange}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="favorites">Favorites First</option>
          </select>

          {(filters.search || filters.language || filters.tag || filters.collection_id || filters.favorites_only) && (
            <button 
              onClick={resetFilters}
              className="p-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
              title="Clear Filters"
            >
              <FilterX className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 ml-4">
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="p-2.5 rounded-xl bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        <button
          onClick={() => openEditor()}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary text-primary-foreground font-medium rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Snippet</span>
        </button>
      </div>
    </header>
  );
}
