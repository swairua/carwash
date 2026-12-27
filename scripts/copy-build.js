// Cross-platform copy of build/ -> dist/ plus an SPA 404 fallback.
// Render publishes dist/. A generated 404.html (identical to index.html)
// lets React Router resolve nested URLs even if no Dashboard rewrite exists.
const fs = require("fs");
const path = require("path");

const root = process.cwd();
const buildDir = path.join(root, "build");
const distDir = path.join(root, "dist");
const apiDir = path.join(root, "api");

fs.rmSync(distDir, { recursive: true, force: true });
fs.cpSync(buildDir, distDir, { recursive: true });

// Keep an in-sync copy inside build/ too, for hosts that publish build/.
const indexHtml = fs.readFileSync(path.join(buildDir, "index.html"), "utf8");
fs.writeFileSync(path.join(buildDir, "404.html"), indexHtml);
fs.writeFileSync(path.join(distDir, "404.html"), indexHtml);

// Copy PHP API into build/dist for XAMPP/Apache deployments.
if (fs.existsSync(apiDir)) {
  for (const target of [buildDir, distDir]) {
    const dest = path.join(target, "api");
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(apiDir, dest, { recursive: true });
  }
  console.log("Copied api/ -> build/api and dist/api");
}

console.log("Copied build/ -> dist/ and generated 404.html SPA fallback");
