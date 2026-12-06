// No browser, server, or dependencies: node tests/static-check.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('app.js', 'utf8').split('const history =')[0];
let samples = [], calls = 0;
const sandbox = { crypto: { getRandomValues(a) { calls++; assert.ok(samples.length); a[0] = samples.shift(); return a; } } };
vm.createContext(sandbox);
vm.runInContext(source, sandbox);
for (const sides of [4,6,8,10,12,20,100]) {
  const limit = 2 ** 32 - (2 ** 32 % sides);
  for (let face = 1; face <= sides; face++) {
    samples = [face - 1]; assert.equal(sandbox.rollDie(sides), face);
  }
  samples = [limit - 1]; assert.equal(sandbox.rollDie(sides), sides);
  if (limit < 2 ** 32) {
    calls = 0; samples = [limit, 4294967295, 0];
    assert.equal(sandbox.rollDie(sides), 1); assert.equal(calls, 3);
  }
}
for (const invalid of [0,1,101,-1,2.5,NaN,'20']) assert.throws(() => sandbox.rollDie(invalid));
vm.runInContext('crypto = undefined; Math.random = () => 0', sandbox);
assert.equal(sandbox.rollDie(20), 1);
vm.runInContext('Math.random = () => 0.9999999999999999', sandbox);
assert.equal(sandbox.rollDie(20), 20);
const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest'));
assert.equal(manifest.display, 'standalone');
for (const key of ['id','start_url','scope']) assert.equal(manifest[key], './');
for (const icon of [...manifest.icons, {src:'./icons/apple-touch-icon.png',sizes:'180x180'}]) {
  const png = fs.readFileSync(icon.src);
  assert.equal(png.subarray(1,4).toString(), 'PNG');
  assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`,icon.sizes);
}
const sw = fs.readFileSync('sw.js','utf8');
const assets = vm.runInNewContext(sw.split("self.addEventListener")[0] + '\nASSETS');
for (const asset of assets) assert.ok(fs.existsSync(asset === './' ? 'index.html' : asset), asset);
for (const file of ['index.html','styles.css','app.js','README.md','manifest.webmanifest','sw.js','icons/icon.svg']) assert.ok(fs.statSync(file).size > 0);
console.log('PASS: all die faces, upper boundaries, rejection sampling, invalid inputs, fallback endpoints, manifest paths, PNG dimensions, cached asset existence, and required files.');
