import { useEffect, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface Member {
  name: string;
  description: string;
  signature?: string;
  kind?: string;
}

interface Declaration {
  name: string;
  description: string;
  kind: string;
  signature?: string;
  members?: Member[];
  exported: boolean;
}

interface FileDoc {
  filePath: string;
  declarations: Declaration[];
}

interface Scope {
  id: string;
  name: string;
  files: FileDoc[];
}

interface DocsData {
  generated: string;
  scopes: Scope[];
}

interface TreeNode {
  type: "dir" | "file";
  name: string;
  children?: TreeNode[];
  filePath?: string;
}

function buildNavTree(files: FileDoc[]): TreeNode[] {
  const root: TreeNode[] = [];

  function findOrCreateDir(children: TreeNode[], name: string): TreeNode {
    let node = children.find((child) => child.type === "dir" && child.name === name);
    if (!node) {
      node = { type: "dir", name, children: [] };
      children.push(node);
    }
    return node;
  }

  files.forEach((file) => {
    const normalized = file.filePath.replace(/\\/g, "/");
    const parts = normalized.split("/");
    let cursor = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      if (isFile) {
        cursor.push({ type: "file", name: part, filePath: file.filePath });
      } else {
        cursor = findOrCreateDir(cursor, part).children!;
      }
    }
  });

  return root;
}

function anchorId(scopeId: string, filePath: string): string {
  return `${scopeId}-${filePath.replace(/[^a-zA-Z0-9]/g, "-")}`;
}

function NavTree({ nodes, scopeId, onNavigate }: { nodes: TreeNode[]; scopeId: string; onNavigate: (id: string) => void }) {
  return (
    <ul className="space-y-0.5">
      {nodes.map((node, idx) => {
        if (node.type === "file") {
          return (
            <li key={idx}>
              <button
                onClick={() => onNavigate(anchorId(scopeId, node.filePath!))}
                className="w-full text-left text-sm py-1.5 px-2 rounded text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors truncate"
              >
                {node.name}
              </button>
            </li>
          );
        }
        return (
          <li key={idx}>
            <details open className="group">
              <summary className="flex items-center gap-1.5 py-1.5 px-2 text-sm font-medium text-gray-700 cursor-pointer rounded hover:bg-gray-100 transition-colors list-none">
                <span className="text-gray-400 text-xs transition-transform group-open:rotate-90">▶</span>
                {node.name}
              </summary>
              <div className="ml-3 pl-3 border-l border-gray-200">
                <NavTree nodes={node.children!} scopeId={scopeId} onNavigate={onNavigate} />
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

function MemberList({ members, filePath }: { members: Member[]; filePath: string }) {
  if (!members?.length) {
    return <p className="text-sm text-gray-400 italic">No documented members.</p>;
  }

  return (
    <div className="mt-3 space-y-3 pl-4 border-l-2 border-gray-200">
      {members.map((member, idx) => {
        const description =
          !member.description || member.description === "No description provided."
            ? `Description pending for ${member.name} in ${filePath}.`
            : member.description;

        return (
          <div key={idx} className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-gray-800">{member.name}</span>
              {member.kind && (
                <span className="text-xs text-gray-400 uppercase tracking-wide">{member.kind}</span>
              )}
            </div>
            {member.signature && (
              <code className="block text-xs bg-gray-50 text-gray-700 px-3 py-2 rounded font-mono overflow-x-auto">
                {member.signature}
              </code>
            )}
            <p className="text-sm text-gray-500">{description}</p>
          </div>
        );
      })}
    </div>
  );
}

function DeclarationCard({ decl, filePath }: { decl: Declaration; filePath: string }) {
  const description =
    !decl.description || decl.description === "No description provided."
      ? `Description pending for ${decl.kind.toLowerCase()} ${decl.name} in ${filePath}.`
      : decl.description;

  return (
    <div className="py-4 border-t border-gray-100 first:border-t-0 first:pt-0">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <span className="text-xs text-gray-400 uppercase tracking-wide">{decl.kind}</span>
          <h4 className="font-semibold text-gray-900">{decl.name}</h4>
        </div>
        {decl.exported && (
          <Badge variant="secondary" className="bg-gray-100 text-gray-600 text-xs">
            exported
          </Badge>
        )}
      </div>
      <p className="mt-2 text-sm text-gray-600 leading-relaxed">{description}</p>
      {decl.signature && (
        <code className="block mt-2 text-sm bg-gray-50 text-gray-700 px-3 py-2 rounded font-mono overflow-x-auto">
          {decl.signature}
        </code>
      )}
      {decl.members && <MemberList members={decl.members} filePath={filePath} />}
    </div>
  );
}

function FileSection({ file, scopeId }: { file: FileDoc; scopeId: string }) {
  return (
    <section id={anchorId(scopeId, file.filePath)} className="bg-white border border-gray-200 rounded-lg p-5 scroll-mt-6">
      <h3 className="text-sm font-medium text-gray-900 pb-3 border-b border-gray-100 break-all">
        {file.filePath}
      </h3>
      {file.declarations.length === 0 ? (
        <p className="py-4 text-sm text-gray-400 italic">No top-level declarations detected.</p>
      ) : (
        <div>
          {file.declarations.map((decl, idx) => (
            <DeclarationCard key={idx} decl={decl} filePath={file.filePath} />
          ))}
        </div>
      )}
    </section>
  );
}

export function DocsPage() {
  const [data, setData] = useState<DocsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/docs/docs.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load documentation");
        return res.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const handleNavigate = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-500">Loading documentation...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-gray-900 font-medium">Failed to load documentation</p>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-gray-200 flex-shrink-0 sticky top-0 h-screen">
        <div className="p-5 border-b border-gray-100">
          <h1 className="text-lg font-semibold text-gray-900">Documentation</h1>
          <p className="text-xs text-gray-400 mt-1">
            Generated {new Date(data.generated).toLocaleDateString()}
          </p>
        </div>
        <ScrollArea className="h-[calc(100vh-80px)]">
          <div className="p-4 space-y-6">
            {data.scopes.map((scope) => (
              <div key={scope.id}>
                <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-2">
                  {scope.name}
                </h2>
                <NavTree
                  nodes={buildNavTree(scope.files)}
                  scopeId={scope.id}
                  onNavigate={handleNavigate}
                />
              </div>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0">
        <ScrollArea className="h-screen">
          <div className="max-w-4xl mx-auto p-8 space-y-10">
            {data.scopes.map((scope) => (
              <section key={scope.id}>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">{scope.name}</h2>
                <div className="space-y-4">
                  {scope.files.map((file) => (
                    <FileSection key={file.filePath} file={file} scopeId={scope.id} />
                  ))}
                </div>
              </section>
            ))}

            {/* Footer */}
            <footer className="pt-6 border-t border-gray-200 text-sm text-gray-400">
              Generated on {new Date(data.generated).toLocaleString()}. Run{" "}
              <code className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 font-mono text-xs">
                npm run docs
              </code>{" "}
              to update.
            </footer>
          </div>
        </ScrollArea>
      </main>
    </div>
  );
}

export default DocsPage;
