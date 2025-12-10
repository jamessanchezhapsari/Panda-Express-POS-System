import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const docsOutputDir = path.join(repoRoot, "client", "public", "docs");

const scopes = [
  {
    id: "client",
    name: "Frontend (client)",
    root: path.join(repoRoot, "client"),
    tsconfig: path.join(repoRoot, "tsconfig.json"),
  },
  {
    id: "server",
    name: "Backend (server)",
    root: path.join(repoRoot, "server", "src"),
    tsconfig: path.join(repoRoot, "server", "tsconfig.json"),
  },
];

const IGNORED_DIRS = new Set([
  "node_modules",
  "dist",
  "build",
  "public",
  "docs",
  "coverage",
  ".git",
]);

function formatType(typeNode, sourceFile) {
  return typeNode ? typeNode.getText(sourceFile) : "any";
}

function getJsDoc(node) {
  const raw = ts.getJSDocCommentsAndTags(node) || [];
  const commentParts = raw
    .map((entry) => {
      if ("comment" in entry && entry.comment) return entry.comment.toString();
      if ("text" in entry && entry.text) return ts.displayPartsToString(entry.text);
      return "";
    })
    .filter(Boolean);
  const combined = commentParts.join(" ").trim();
  return combined || "No description provided.";
}

function extractMembers(memberNodes, sourceFile) {
  return memberNodes.map((member) => {
    const name = member.name ? member.name.getText(sourceFile) : "(anonymous)";
    const description = getJsDoc(member);
    let signature = "";

    if (ts.isMethodDeclaration(member) || ts.isMethodSignature(member) || ts.isConstructorDeclaration(member)) {
      const params = (member.parameters || []).map((param) => {
        const paramName = param.name.getText(sourceFile);
        const paramType = formatType(param.type, sourceFile);
        return `${paramName}: ${paramType}`;
      });
      const returnType = ts.isConstructorDeclaration(member)
        ? "this"
        : formatType(member.type, sourceFile);
      signature = `(${params.join(", ")}) => ${returnType}`;
    } else if (ts.isPropertyDeclaration(member) || ts.isPropertySignature(member)) {
      signature = formatType(member.type, sourceFile);
    }

    return { name, description, signature };
  });
}

function describeDeclaration(node, sourceFile) {
  const common = {
    name: node.name ? node.name.getText(sourceFile) : "(default)",
    description: getJsDoc(node),
  };

  if (
    ts.isFunctionDeclaration(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isMethodSignature(node) ||
    ts.isFunctionExpression(node) ||
    ts.isArrowFunction(node)
  ) {
    const params = (node.parameters || []).map((param) => {
      const paramName = param.name.getText(sourceFile);
      const paramType = formatType(param.type, sourceFile);
      return `${paramName}: ${paramType}`;
    });
    const returnType = formatType(node.type, sourceFile);
    return {
      ...common,
      kind: "Function",
      signature: `(${params.join(", ")}) => ${returnType}`,
    };
  }

  if (ts.isClassDeclaration(node)) {
    const members = extractMembers(node.members, sourceFile);
    return { ...common, kind: "Class", members };
  }

  if (ts.isInterfaceDeclaration(node)) {
    const members = extractMembers(node.members, sourceFile);
    return { ...common, kind: "Interface", members };
  }

  if (ts.isTypeAliasDeclaration(node)) {
    return { ...common, kind: "Type Alias", signature: node.type.getText(sourceFile) };
  }

  if (ts.isEnumDeclaration(node)) {
    const members = node.members.map((member) => ({
      name: member.name.getText(sourceFile),
      description: getJsDoc(member),
    }));
    return { ...common, kind: "Enum", members };
  }

  if (ts.isVariableStatement(node)) {
    const declarations = node.declarationList.declarations.map((decl) => {
      const name = decl.name.getText(sourceFile);
      const description = getJsDoc(decl);
      const initializer = decl.initializer;
      let kind = "Variable";
      let signature = formatType(decl.type, sourceFile);
      if (initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))) {
        const fnInfo = describeDeclaration(initializer, sourceFile);
        kind = fnInfo.kind;
        signature = fnInfo.signature;
      }
      return { name, description, kind, signature };
    });
    return { ...common, kind: "Variables", members: declarations };
  }

  return { ...common, kind: node.kind && ts.SyntaxKind[node.kind] ? ts.SyntaxKind[node.kind] : "Declaration" };
}

async function getAllTsFiles(rootDir) {
  const files = [];
  async function walk(current) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".d.ts")) {
        files.push(fullPath);
      }
    }
  }
  await walk(rootDir);
  return files.sort();
}

function buildProgram(tsconfigPath, fileList) {
  const configJson = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
  const parsedConfig = ts.parseJsonConfigFileContent(
    configJson.config,
    ts.sys,
    path.dirname(tsconfigPath),
    undefined,
    tsconfigPath,
  );
  const options = parsedConfig.options;
  return ts.createProgram({ rootNames: fileList, options });
}

function gatherDocs(program, files) {
  return files.map((fileName) => {
    const sourceFile = program.getSourceFile(fileName);
    if (!sourceFile) return null;
    const declarations = [];
    sourceFile.forEachChild((node) => {
      const modifiers = ts.getCombinedModifierFlags(node);
      const isExported = Boolean(modifiers & ts.ModifierFlags.Export) ||
        (ts.isVariableStatement(node) && node.declarationList.declarations.some((decl) =>
          decl.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
        ));

      // Always document file-level declarations, but prioritize exported ones
      if (
        ts.isFunctionDeclaration(node) ||
        ts.isClassDeclaration(node) ||
        ts.isInterfaceDeclaration(node) ||
        ts.isTypeAliasDeclaration(node) ||
        ts.isEnumDeclaration(node) ||
        ts.isVariableStatement(node)
      ) {
        const detail = describeDeclaration(node, sourceFile);
        declarations.push({ ...detail, exported: isExported });
      }
    });

    const pathParts = fileName.replace(repoRoot + path.sep, "");
    return {
      filePath: pathParts,
      declarations: declarations.length
        ? declarations.sort((a, b) => Number(b.exported) - Number(a.exported))
        : [],
    };
  }).filter(Boolean);
}

function renderMembers(members) {
  if (!members?.length) return "<p class=\"muted\">No documented members.</p>";
  const items = members
    .map((member) => {
      const signature = member.signature ? `<code class="signature">${member.signature}</code>` : "";
      return `<div class="member"><div class="member-header"><span class="member-name">${member.name}</span>${signature}</div><p>${member.description}</p></div>`;
    })
    .join("\n");
  return `<div class="member-list">${items}</div>`;
}

function renderMembersWithFallback(members, filePath) {
  if (!members?.length) return "<p class=\"muted\">No documented members.</p>";
  const items = members
    .map((member) => {
      const needsFallback = !member.description || member.description === "No description provided.";
      const description = needsFallback
        ? `Description pending for ${member.name} in ${filePath}.`
        : member.description;
      const signature = member.signature ? `<code class="signature">${member.signature}</code>` : "";
      return `<div class="member"><div class="member-header"><span class="member-name">${member.name}</span>${signature}</div><p>${description}</p></div>`;
    })
    .join("\n");
  return `<div class="member-list">${items}</div>`;
}

function renderDeclarations(declarations, filePath) {
  if (!declarations.length) return "<p class=\"muted\">No top-level declarations detected.</p>";
  return declarations
    .map((decl) => {
      const badge = decl.exported ? `<span class="badge">exported</span>` : "";
      const needsFallback = !decl.description || decl.description === "No description provided.";
      const description = needsFallback
        ? `Description pending for ${decl.kind.toLowerCase()} ${decl.name} in ${filePath}.`
        : decl.description;
      const members = decl.members ? renderMembersWithFallback(decl.members, filePath) : "";
      const signature = decl.signature ? `<code class="signature">${decl.signature}</code>` : "";
      return `<article class="declaration"><header><div><div class="kind">${decl.kind}</div><h4>${decl.name}</h4></div>${badge}</header><p>${description}</p>${signature}${members}</article>`;
    })
    .join("\n");
}

function anchorId(scopeId, filePath) {
  return `${scopeId}-${filePath.replace(/[^a-zA-Z0-9]/g, "-")}`;
}

function buildNavTree(scopeId, docs) {
  const root = [];

  function findOrCreateDir(children, name) {
    let node = children.find((child) => child.type === "dir" && child.name === name);
    if (!node) {
      node = { type: "dir", name, children: [] };
      children.push(node);
    }
    return node;
  }

  docs.forEach((doc) => {
    const normalized = doc.filePath.replace(/\\/g, "/");
    const parts = normalized.split("/");
    let cursor = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      if (isFile) {
        cursor.push({ type: "file", name: part, href: `#${anchorId(scopeId, doc.filePath)}` });
      } else {
        cursor = findOrCreateDir(cursor, part).children;
      }
    }
  });

  return root;
}

function renderNavTree(nodes) {
  return `<ul class="tree">${nodes
    .map((node) => {
      if (node.type === "file") {
        return `<li class="tree-file"><a href="${node.href}">${node.name}</a></li>`;
      }
      return `<li class="tree-dir"><details open><summary>${node.name}</summary>${renderNavTree(node.children)}</details></li>`;
    })
    .join("\n")}</ul>`;
}

function renderScope(scope, docs) {
  const navTree = buildNavTree(scope.id, docs);
  const fileSections = docs
    .map((doc) => `<section id="${anchorId(scope.id, doc.filePath)}" class="file">
      <h3>${doc.filePath}</h3>
      ${renderDeclarations(doc.declarations, doc.filePath)}
    </section>`)
    .join("\n");

  return {
    nav: `<div class="scope-nav"><h3>${scope.name}</h3>${renderNavTree(navTree)}</div>`,
    body: `<section class="scope" id="scope-${scope.id}"><h2>${scope.name}</h2>${fileSections}</section>`,
  };
}

function htmlTemplate(navContent, bodyContent) {
  const updated = new Date().toISOString();
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project Documentation</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap');
    :root {
      --bg: #f6f7fb;
      --nav-bg: #0b1021;
      --card: #ffffff;
      --muted: #5b6475;
      --border: #e2e8f0;
      --accent: #22d3ee;
      --shadow: 0 15px 60px rgba(15, 23, 42, 0.08);
      font-family: "Space Grotesk", "Inter", system-ui, -apple-system, sans-serif;
      color: #0f172a;
      background: var(--bg);
      line-height: 1.6;
      text-rendering: optimizeLegibility;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      display: grid;
      grid-template-columns: 320px minmax(0, 1fr);
      min-height: 100vh;
      background:
        radial-gradient(circle at 18% 20%, rgba(14, 165, 233, 0.10), transparent 28%),
        radial-gradient(circle at 82% 10%, rgba(79, 70, 229, 0.10), transparent 26%),
        var(--bg);
    }
    nav {
      background: linear-gradient(180deg, #0b1021 0%, #0d1833 60%, #0b1227 100%);
      color: #e2e8f0;
      padding: 28px 22px;
      position: sticky;
      top: 0;
      height: 100vh;
      overflow-y: auto;
      border-right: 1px solid rgba(255, 255, 255, 0.06);
      box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.04), 6px 0 30px rgba(0, 0, 0, 0.16);
    }
    nav::-webkit-scrollbar { width: 10px; }
    nav::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 999px; }
    nav::-webkit-scrollbar-track { background: transparent; }
    .nav-header { display: flex; flex-direction: column; gap: 4px; margin-bottom: 16px; }
    .eyebrow { text-transform: uppercase; letter-spacing: 0.1em; font-size: 0.78rem; color: #a5b4fc; }
    nav h1 { font-size: 1.55rem; margin: 0; }
    .nav-subtitle { margin: 0; color: #cbd5e1; font-size: 0.98rem; }
    .nav-sections { display: flex; flex-direction: column; gap: 16px; }
    .scope-nav {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 16px;
      padding: 14px;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }
    .scope-nav h3 {
      margin: 0 0 10px 0;
      font-size: 0.9rem;
      letter-spacing: 0.04em;
      color: #c7d2fe;
      text-transform: uppercase;
    }
    .tree {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 4px;
    }
    .tree details {
      border-radius: 10px;
      transition: background 0.12s ease;
    }
    .tree summary {
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 10px;
      color: #e2e8f0;
      font-size: 0.95rem;
      font-weight: 600;
      list-style: none;
    }
    .tree summary::-webkit-details-marker { display: none; }
    .tree summary::before {
      content: "▸";
      display: inline-block;
      width: 12px;
      transition: transform 0.12s ease;
      color: #cbd5e1;
    }
    .tree details[open] > summary::before { transform: rotate(90deg); }
    .tree details[open] > summary { background: rgba(255, 255, 255, 0.05); }
    .tree ul {
      list-style: none;
      margin: 4px 0 6px 14px;
      padding-left: 10px;
      border-left: 1px solid rgba(255, 255, 255, 0.08);
      display: grid;
      gap: 4px;
    }
    .tree-file a {
      display: block;
      color: #e2e8f0;
      text-decoration: none;
      font-size: 0.94rem;
      padding: 7px 10px;
      border-radius: 10px;
      border: 1px solid transparent;
      transition: all 0.12s ease;
    }
    .tree-file a:hover {
      color: var(--accent);
      background: rgba(255, 255, 255, 0.08);
      border-color: rgba(255, 255, 255, 0.08);
      transform: translateX(3px);
    }
    .tree-file a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    main {
      padding: 32px 36px 48px;
      max-width: 1180px;
      width: 100%;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 22px;
    }
    .scope { display: flex; flex-direction: column; gap: 16px; }
    h2 { margin: 0; font-size: 1.25rem; letter-spacing: 0.02em; }
    .file {
      background: var(--card);
      border: 1px solid var(--border);
      border-left: 5px solid #0ea5e9;
      border-radius: 18px;
      padding: 18px 18px 14px;
      box-shadow: var(--shadow);
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .file:hover { transform: translateY(-2px); box-shadow: 0 20px 50px rgba(15, 23, 42, 0.12); }
    h3 { margin: 0; word-break: break-word; font-size: 1.05rem; color: #0f172a; }
    .declaration {
      border-top: 1px solid var(--border);
      padding-top: 12px;
      margin-top: 8px;
      display: grid;
      gap: 6px;
    }
    .declaration:first-of-type { border-top: none; padding-top: 0; margin-top: 0; }
    .declaration header { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .declaration h4 { margin: 0; font-size: 1rem; }
    .kind {
      font-size: 0.78rem;
      color: #334155;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .signature {
      display: block;
      background: #0f172a;
      color: #e2e8f0;
      padding: 10px 12px;
      border-radius: 12px;
      margin: 4px 0 2px;
      white-space: pre-wrap;
      font-family: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
      font-size: 0.9rem;
    }
    .badge {
      background: #22c55e;
      color: #0f172a;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 600;
      border: 1px solid rgba(15, 23, 42, 0.06);
    }
    .member-list {
      border-left: 3px solid #0ea5e9;
      padding-left: 12px;
      margin-top: 4px;
      display: grid;
      gap: 10px;
      background: #f8fafc;
      border-radius: 10px;
      padding: 12px;
    }
    .member { display: grid; gap: 6px; }
    .member-name { font-weight: 600; color: #0f172a; }
    .member-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .muted { color: var(--muted); }
    footer {
      color: var(--muted);
      font-size: 0.95rem;
      padding: 10px 4px 20px;
      border-top: 1px solid var(--border);
    }
    a { color: #0ea5e9; }
    @media (max-width: 1100px) {
      body { grid-template-columns: 1fr; }
      nav {
        position: sticky;
        height: auto;
        top: 0;
        border-right: none;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      main { padding: 24px 22px 36px; }
    }
    @media (max-width: 640px) {
      nav { padding: 22px 18px; }
      .file { padding: 16px; }
      nav a { font-size: 0.92rem; }
    }
  </style>
</head>
<body>
  <nav>
    <div class="nav-header">
      <span class="eyebrow">Reference</span>
      <h1>Project Docs</h1>
      <p class="nav-subtitle">Auto-generated from source on ${updated}</p>
    </div>
    <div class="nav-sections">
      ${navContent}
    </div>
  </nav>
  <main>
    ${bodyContent}
    <footer>Generated on ${updated}. Keep this file in sync by running npm run docs.</footer>
  </main>
</body>
</html>`;
}

async function writeDocs() {
  await fs.mkdir(docsOutputDir, { recursive: true });
  const scopeFragments = [];
  const jsonScopes = [];

  for (const scope of scopes) {
    const files = await getAllTsFiles(scope.root);
    const program = buildProgram(scope.tsconfig, files);
    const docs = gatherDocs(program, files);
    scopeFragments.push(renderScope(scope, docs));

    // Collect raw data for JSON output
    jsonScopes.push({
      id: scope.id,
      name: scope.name,
      files: docs,
    });
  }

  const nav = scopeFragments.map((frag) => frag.nav).join("\n");
  const body = scopeFragments.map((frag) => frag.body).join("\n");
  const html = htmlTemplate(nav, body);
  await fs.writeFile(path.join(docsOutputDir, "index.html"), html, "utf8");

  // Write JSON data for React component
  const jsonData = {
    generated: new Date().toISOString(),
    scopes: jsonScopes,
  };
  await fs.writeFile(path.join(docsOutputDir, "docs.json"), JSON.stringify(jsonData, null, 2), "utf8");
}

writeDocs().catch((err) => {
  console.error("Failed to generate docs", err);
  process.exit(1);
});
