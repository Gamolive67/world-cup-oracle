const fs = require('fs');
const path = require('path');

const suiDir = path.join(__dirname, '..', 'node_modules', '@mysten', 'sui');
const pkgPath = path.join(suiDir, 'package.json');

if (!fs.existsSync(pkgPath)) {
  console.log('patch-mysten-sui: @mysten/sui not found, skipping');
  process.exit(0);
}

// Create stub directories and files
const stubs = ['grpc', 'jsonRpc'];
for (const name of stubs) {
  const dir = path.join(suiDir, 'dist', 'esm', name);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'index.js');
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, 'export default {};\n');
    console.log(`patch-mysten-sui: created stub ${name}/index.js`);
  }
}

// Patch package.json exports
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
let changed = false;
if (!pkg.exports['./grpc']) {
  pkg.exports['./grpc'] = './dist/esm/grpc/index.js';
  changed = true;
}
if (!pkg.exports['./jsonRpc']) {
  pkg.exports['./jsonRpc'] = './dist/esm/jsonRpc/index.js';
  changed = true;
}
if (changed) {
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
  console.log('patch-mysten-sui: patched @mysten/sui/package.json exports');
}
