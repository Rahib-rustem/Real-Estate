const fs = require('fs');
const path = require('path');

function copyToCjs(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });

  // Read the file content
  let content = fs.readFileSync(src, 'utf8');

  // Fix require paths in .cjs files
  if (dst.endsWith('.cjs')) {
    // Fix require("./i18n") -> require("./i18n/index.cjs")
    content = content.replace(/require\("\.\/i18n"\)/g, 'require("./i18n/index.cjs")');
    // Fix require("./foo.js") -> require("./foo.cjs")
    content = content.replace(/require\("([^"]+)\.js"\)/g, 'require("$1.cjs")');
  }

  fs.writeFileSync(dst, content);
}

function walk(dir) {
  const files = fs.readdirSync(dir);
  files.forEach(f => {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) {
      walk(p);
    } else if (path.extname(f) === '.js') {
      // Convert dist-cjs/ path to dist/ and .js to .cjs
      const cjs = p.replace('dist-cjs/', 'dist/').replace(/\.js$/, '.cjs');
      copyToCjs(p, cjs);

      // Also copy .d.ts files
      const dts = p.replace(/\.js$/, '.d.ts');
      if (fs.existsSync(dts)) {
        const dtsCjs = cjs.replace(/\.cjs$/, '.d.ts');
        copyToCjs(dts, dtsCjs);
      }

      // Copy .js.map files if they exist
      const map = p + '.map';
      if (fs.existsSync(map)) {
        const mapCjs = cjs + '.map';
        copyToCjs(map, mapCjs);
      }

      // Copy .d.ts.map files if they exist
      const dtsMap = dts + '.map';
      if (fs.existsSync(dtsMap)) {
        const dtsMapCjs = cjs.replace(/\.cjs$/, '.d.ts.map');
        copyToCjs(dtsMap, dtsMapCjs);
      }
    }
  });
}

walk('dist-cjs');
console.log('✅ CommonJS files copied successfully');
