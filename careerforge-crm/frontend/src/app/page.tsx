import { Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Layers className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl">CareerForge CRM</CardTitle>
          <CardDescription>
            Independent Next.js App Router frontend initialized with Tailwind CSS, shadcn/ui tokens,
            Redux Toolkit, and RTK Query.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground">Phase 2 Foundation Ready</span>
          <Button type="button" variant="outline" disabled>
            Dashboard Scheduled in Phase 8
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
