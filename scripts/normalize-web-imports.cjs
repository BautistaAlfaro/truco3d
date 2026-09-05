const fs = require("fs");
const path = require("path");

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(fullPath));
    } else if (file.endsWith(".ts") || file.endsWith(".tsx")) {
      results.push(fullPath);
    }
  });
  return results;
}

const files = walk(path.join(__dirname, "../apps/web/src"));
files.forEach(f => {
  let content = fs.readFileSync(f, "utf8");
  const modified = content.replace(/(from\s+["']\..*?)\.js(["'])/g, "$1$2");
  if (modified !== content) {
    fs.writeFileSync(f, modified, "utf8");
    console.log("Normalized: " + f);
  }
});
