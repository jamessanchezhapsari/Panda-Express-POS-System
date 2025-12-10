import { useEffect } from "react";

export function DocsPage() {
  useEffect(() => {
    window.location.href = "/docs/index.html";
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="text-center">
        <p className="text-lg font-medium">Loading documentation…</p>
        <p className="text-sm text-muted-foreground">If you are not redirected automatically, visit /docs/index.html</p>
      </div>
    </div>
  );
}

export default DocsPage;
