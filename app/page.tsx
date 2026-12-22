import { FolderTree, Layers, Server } from "lucide-react";

export default function WorkspaceStatusPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">CareerForge CRM</h1>
            <p className="text-sm text-slate-400">
              Phase 2 — Independent Frontend &amp; Backend Workspace
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-indigo-300">
              <FolderTree className="h-4 w-4" />
              <span>Frontend App</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              <code className="text-slate-200">careerforge-crm/frontend/</code> — Next.js App
              Router, Tailwind CSS, shadcn/ui, Redux Toolkit &amp; RTK Query.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-cyan-300">
              <Server className="h-4 w-4" />
              <span>Backend API</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              <code className="text-slate-200">careerforge-crm/backend/</code> — Express,
              TypeScript, Prisma ORM, Helmet, CORS, Pino &amp; rate limiting.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
