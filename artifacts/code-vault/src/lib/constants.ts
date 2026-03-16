export const LANGUAGE_COLORS: Record<string, string> = {
  javascript: "bg-yellow-400/20 text-yellow-600 dark:text-yellow-400",
  typescript: "bg-blue-500/20 text-blue-600 dark:text-blue-400",
  python: "bg-sky-500/20 text-sky-600 dark:text-sky-400",
  html: "bg-orange-500/20 text-orange-600 dark:text-orange-400",
  css: "bg-teal-500/20 text-teal-600 dark:text-teal-400",
  rust: "bg-orange-700/20 text-orange-800 dark:text-orange-500",
  go: "bg-cyan-500/20 text-cyan-600 dark:text-cyan-400",
  json: "bg-green-500/20 text-green-600 dark:text-green-400",
  markdown: "bg-zinc-500/20 text-zinc-600 dark:text-zinc-400",
  sql: "bg-pink-500/20 text-pink-600 dark:text-pink-400",
  bash: "bg-gray-500/20 text-gray-600 dark:text-gray-400",
  default: "bg-primary/20 text-primary"
};

export const EXTENSION_MAP: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  html: "html",
  css: "css",
  rs: "rust",
  go: "go",
  json: "json",
  md: "markdown",
  sql: "sql",
  sh: "bash",
};

export const AVAILABLE_LANGUAGES = [
  "javascript", "typescript", "python", "html", "css", 
  "rust", "go", "json", "markdown", "sql", "bash", "java", 
  "c", "cpp", "csharp", "php", "ruby", "swift", "kotlin", "plaintext"
];
