/* Writes templates/versions.json: a short content hash for every picture in
   templates/manifest.json. The service worker compares these hashes to reuse
   unchanged pictures from the previous version instead of downloading the
   whole library again. Run `npm run versions` whenever pictures change;
   `npm run check` fails if the file is out of date. */
const crypto = require("node:crypto"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, "..");
const target = path.join(root, "templates/versions.json");
// Text pictures (SVG, JSON) are hashed with LF line endings, as git stores and
// GitHub Pages serves them, so a Windows checkout with CRLF gets the same hash.
function bytes(file) {
  const data = fs.readFileSync(path.join(root, file));
  return /\.(svg|json)$/i.test(file)
    ? Buffer.from(data.toString("utf8").replace(/\r\n/g, "\n"))
    : data;
}
function versions() {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "templates/manifest.json")),
  );
  const files = [
    ...new Set(
      Object.values(manifest)
        .flat()
        .map((item) => item.file),
    ),
  ].sort();
  return Object.fromEntries(
    files.map((file) => [
      file,
      crypto
        .createHash("sha256")
        .update(bytes(file))
        .digest("hex")
        .slice(0, 12),
    ]),
  );
}
const text = () => JSON.stringify(versions(), null, 1) + "\n";
module.exports = { text, target };
if (require.main === module) {
  fs.writeFileSync(target, text());
  console.log("templates/versions.json written");
}
