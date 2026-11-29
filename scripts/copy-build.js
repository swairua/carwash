// Cross-platform replacement for "cp -r build dist".
// Wipes dist and copies the fresh production build into it so Render always
// publishes exactly what react-scripts just produced (including _redirects).
const fs = require("fs");
const path = require("path");

const root = process.cwd();
const buildDir = path.join(root, "build");
const distDir = path.join(root, "dist");

fs.rmSync(distDir, { recursive: true, force: true });
fs.cpSync(buildDir, distDir, { recursive: true });

console.log("Copied build/ -> dist/ (SPA fallback included)");
