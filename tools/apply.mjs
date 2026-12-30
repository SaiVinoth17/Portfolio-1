import fs from "node:fs";
const report = JSON.parse(fs.readFileSync("tools/review/metrics.json"));
const selected = report.candidates.find((c) => c.file === process.argv[2]);
if (!selected || selected.size !== 512)
  throw Error("Select a reviewed 512 px atlas filename");
if (
  JSON.stringify(report.tunnel.source) !==
    JSON.stringify(report.tunnel.decoded) ||
  report.tunnel.before <= report.tunnel.after
)
  throw Error("Tunnel validation failed");
fs.copyFileSync(
  "tools/review/" + selected.file,
  "public/reference/assets/atlases/folds.ktx2",
);
fs.copyFileSync(
  "tools/review/tunnel.glb",
  "public/reference/assets/models/tunnel-draco.glb",
);
