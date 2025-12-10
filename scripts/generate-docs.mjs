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

function getJsDoc(node, sourceFile) {
  // First, try to extract from leading comment ranges (most reliable for /** comments)
  if (sourceFile) {
    const nodeStart = node.getFullStart();
    const leadingComments = ts.getLeadingCommentRanges(sourceFile.text, nodeStart) || [];

    for (const range of leadingComments) {
      if (range.kind === ts.SyntaxKind.MultiLineCommentTrivia) {
        const commentText = sourceFile.text.slice(range.pos, range.end);
        // Check if it's a JSDoc comment (starts with /**)
        if (commentText.startsWith("/**")) {
          // Extract description: text after /** and before first @tag or */
          const lines = commentText
            .slice(3, -2) // Remove /** and */
            .split("\n")
            .map(line => line.replace(/^\s*\*\s?/, "").trim()); // Remove leading * and whitespace

          // Get lines before first @tag (excluding @fileoverview content)
          const descriptionLines = [];
          let foundFileOverview = false;
          for (const line of lines) {
            if (line.startsWith("@fileoverview")) {
              foundFileOverview = true;
              continue;
            }
            if (line.startsWith("@module")) {
              continue; // Skip @module tags
            }
            if (line.startsWith("@")) {
              break; // Stop at other @ tags
            }
            if (line && !foundFileOverview) {
              descriptionLines.push(line);
            } else if (line && foundFileOverview) {
              // If we found @fileoverview, skip until we hit another section
              descriptionLines.push(line);
              foundFileOverview = false;
            }
          }

          const content = descriptionLines.join(" ").trim();
          if (content) {
            return content;
          }
        }
      }
    }
  }

  // Fallback: Get JSDoc comments attached to the node via TypeScript API
  const jsDocs = ts.getJSDocCommentsAndTags(node) || [];
  const commentParts = jsDocs
    .map((entry) => {
      // Handle JSDoc comment nodes
      if (entry.kind === ts.SyntaxKind.JSDoc && entry.comment) {
        if (typeof entry.comment === "string") return entry.comment;
        if (Array.isArray(entry.comment)) {
          return entry.comment.map(part => part.text || "").join("");
        }
      }
      if ("comment" in entry && entry.comment) {
        if (typeof entry.comment === "string") return entry.comment;
        return String(entry.comment);
      }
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
    const description = getJsDoc(member, sourceFile);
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
    description: getJsDoc(node, sourceFile),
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
      description: getJsDoc(member, sourceFile),
    }));
    return { ...common, kind: "Enum", members };
  }

  if (ts.isVariableStatement(node)) {
    const declarations = node.declarationList.declarations.map((decl) => {
      const name = decl.name.getText(sourceFile);
      const description = getJsDoc(decl, sourceFile);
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

async function writeDocs() {
  await fs.mkdir(docsOutputDir, { recursive: true });
  const jsonScopes = [];

  for (const scope of scopes) {
    const files = await getAllTsFiles(scope.root);
    const program = buildProgram(scope.tsconfig, files);
    const docs = gatherDocs(program, files);

    jsonScopes.push({
      id: scope.id,
      name: scope.name,
      files: docs,
    });
  }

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
