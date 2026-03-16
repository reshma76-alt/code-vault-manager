import { useGetSnippetStats } from "@workspace/api-client-react";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { Code2, Folder, Tag, Star } from "lucide-react";
import { SnippetCard } from "@/components/snippets/SnippetCard";

export default function Dashboard() {
  const { data: stats } = useGetSnippetStats();

  const statCards = [
    { label: "Total Snippets", value: stats?.totalSnippets || 0, icon: Code2, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Collections", value: stats?.totalCollections || 0, icon: Folder, color: "text-purple-500", bg: "bg-purple-500/10" },
    { label: "Total Tags", value: stats?.totalTags || 0, icon: Tag, color: "text-pink-500", bg: "bg-pink-500/10" },
    { label: "Favorites", value: stats?.favoriteCount || 0, icon: Star, color: "text-yellow-500", bg: "bg-yellow-500/10" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="bg-card border border-border p-5 rounded-2xl shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-300 flex items-center gap-4">
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <Icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
                <h4 className="text-2xl font-bold text-foreground">{stat.value}</h4>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <DashboardCharts />

      {/* Recent Snippets */}
      <div>
        <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
          <Code2 className="w-5 h-5 text-primary" />
          Recently Added
        </h2>
        
        {stats?.recentSnippets?.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {stats.recentSnippets.map(snippet => (
              <SnippetCard key={snippet.id} snippet={snippet} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-card border border-border border-dashed rounded-2xl">
            <Code2 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-foreground">No snippets yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto mt-1">
              Create your first snippet to start building your code vault.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
