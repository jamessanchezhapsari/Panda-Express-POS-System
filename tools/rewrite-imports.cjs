const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const CLIENT = path.join(ROOT, "client");

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      walk(full);
    } else if (/\.tsx?$/.test(e.name)) {
      processFile(full);
    }
  }
}

function processFile(file) {
  let s = fs.readFileSync(file, "utf8");
  const original = s;
  // Replace relative imports that reach a 'components/...' path with '@/components/...'
  // Examples: from "../components/ui/button" -> from "@/components/ui/button"
  s = s.replace(
    /from\s+(['"])((?:\.\.?\/)+)components\/(.+?)\1/g,
    (m, quote, rel, rest) => {
      return `from ${quote}@/components/${rest}${quote}`;
    }
  );
  // Also handle imports that accidentally point to 'src/features/kiosk/components' explicitly
  s = s.replace(
    /from\s+(['"])src\/features\/kiosk\/components\/(.+?)\1/g,
    (m, quote, rest) => {
      return `from ${quote}@/components/${rest}${quote}`;
    }
  );

  if (s !== original) {
    fs.writeFileSync(file, s, "utf8");
    console.log("Updated:", path.relative(ROOT, file));
  }
}

walk(CLIENT);
console.log("Done.");
