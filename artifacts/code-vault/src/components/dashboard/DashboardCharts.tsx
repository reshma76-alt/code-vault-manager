import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Filler } from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { useGetSnippetStats } from "@workspace/api-client-react";
import { useTheme } from "../theme-provider";
import { Skeleton } from "@/components/ui/skeleton";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Filler);

export function DashboardCharts() {
  const { data: stats, isLoading } = useGetSnippetStats();
  const { theme } = useTheme();

  const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const textColor = isDark ? "#e2e8f0" : "#1e293b";
  const gridColor = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)";

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: textColor } }
    },
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Skeleton className="h-[300px] rounded-2xl" />
        <Skeleton className="h-[300px] rounded-2xl" />
        <Skeleton className="h-[300px] rounded-2xl" />
      </div>
    );
  }

  if (!stats) return null;

  // Doughnut Chart Data
  const doughnutData = {
    labels: stats.languageBreakdown.map(l => l.language),
    datasets: [{
      data: stats.languageBreakdown.map(l => l.count),
      backgroundColor: ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#ec4899', '#14b8a6'],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };

  const barColors = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#ec4899', '#14b8a6', '#f97316', '#06b6d4'];

  // Bar Chart Data
  const barData = {
    labels: stats.snippetsPerCollection.map(c => c.collection || "Uncategorized"),
    datasets: [{
      label: 'Snippets',
      data: stats.snippetsPerCollection.map(c => c.count),
      backgroundColor: stats.snippetsPerCollection.map((_, i) => barColors[i % barColors.length]),
      borderRadius: 6,
    }]
  };

  const barOptions = {
    ...commonOptions,
    scales: {
      y: { ticks: { color: textColor, stepSize: 1 }, grid: { color: gridColor } },
      x: { ticks: { color: textColor }, grid: { display: false } }
    }
  };

  // Line Chart Data
  const lineData = {
    labels: stats.recentActivity.map(a => new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
    datasets: [{
      label: 'New Snippets',
      data: stats.recentActivity.map(a => a.count),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.2)',
      tension: 0.4,
      fill: true,
    }]
  };

  const lineOptions = {
    ...commonOptions,
    scales: {
      y: { ticks: { color: textColor, stepSize: 1 }, grid: { color: gridColor }, beginAtZero: true },
      x: { ticks: { color: textColor }, grid: { display: false } }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="bg-card border border-border p-5 rounded-2xl shadow-sm hover:shadow-md transition-all">
        <h3 className="font-semibold mb-4 text-foreground">Language Usage</h3>
        <div className="h-[220px] flex justify-center">
          {stats.languageBreakdown.length > 0 ? <Doughnut data={doughnutData} options={commonOptions} /> : <div className="text-muted-foreground flex items-center justify-center h-full">No data</div>}
        </div>
      </div>

      <div className="bg-card border border-border p-5 rounded-2xl shadow-sm hover:shadow-md transition-all">
        <h3 className="font-semibold mb-4 text-foreground">Snippets per Collection</h3>
        <div className="h-[220px]">
           {stats.snippetsPerCollection.length > 0 ? <Bar data={barData} options={barOptions} /> : <div className="text-muted-foreground flex items-center justify-center h-full">No data</div>}
        </div>
      </div>

      <div className="bg-card border border-border p-5 rounded-2xl shadow-sm hover:shadow-md transition-all">
        <h3 className="font-semibold mb-4 text-foreground">Activity (Last 7 Days)</h3>
        <div className="h-[220px]">
           {stats.recentActivity.length > 0 ? <Line data={lineData} options={lineOptions} /> : <div className="text-muted-foreground flex items-center justify-center h-full">No data</div>}
        </div>
      </div>
    </div>
  );
}
