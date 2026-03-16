import { createContext, useContext, useState, ReactNode } from "react";
import type { GetSnippetsParams } from "@workspace/api-client-react";

interface AppState {
  filters: GetSnippetsParams;
  setFilters: (filters: Partial<GetSnippetsParams>) => void;
  resetFilters: () => void;
  isEditorOpen: boolean;
  setIsEditorOpen: (open: boolean) => void;
  editingSnippetId: number | null;
  setEditingSnippetId: (id: number | null) => void;
  openEditor: (id?: number) => void;
}

const AppContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [filters, setFiltersState] = useState<GetSnippetsParams>({ sort: "newest" });
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingSnippetId, setEditingSnippetId] = useState<number | null>(null);

  const setFilters = (newFilters: Partial<GetSnippetsParams>) => {
    setFiltersState((prev) => ({ ...prev, ...newFilters }));
  };

  const resetFilters = () => {
    setFiltersState({ sort: "newest" });
  };

  const openEditor = (id?: number) => {
    setEditingSnippetId(id || null);
    setIsEditorOpen(true);
  };

  return (
    <AppContext.Provider
      value={{
        filters,
        setFilters,
        resetFilters,
        isEditorOpen,
        setIsEditorOpen,
        editingSnippetId,
        setEditingSnippetId,
        openEditor,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppStore must be used within AppProvider");
  return context;
}
