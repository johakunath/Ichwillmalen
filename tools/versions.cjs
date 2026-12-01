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
        .update(fs.readFileSync(path.join(root, file)))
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
