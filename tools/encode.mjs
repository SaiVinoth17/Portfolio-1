import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import draco from "draco3dgltf";

const review = "tools/review";

fs.mkdirSync(review, { recursive: true });
const platform = process.platform === "win32" ? "win" : process.platform;
const encoder =
  process.env.BASISU ||
  path.resolve(
    "tools/node_modules/basisu/bin",
    platform,
    process.arch,
    platform === "win" ? "basisu.exe" : "basisu",
  );
const names = ["angelfish", "goldfish", "wolf", "seal"];
const maps = names.map((name) => "tools/sources/ao/" + name + ".webp");
const bytes = (file) => fs.statSync(file).size;
const candidates = [];
for (const size of [512, 1024]) {
  const tiles = await Promise.all(
    maps.map(async (file, i) => {
      // Pack the authored ambient occlusion channel. Extend edge texels across the gutter.
      const input = await sharp(file)
        .resize(size - 8, size - 8)
        .extractChannel(0)
        .extend({ top: 4, bottom: 4, left: 4, right: 4, extendWith: "copy" })
        .png()
        .toBuffer();
      return { input, left: (i % 2) * size, top: Math.floor(i / 2) * size };
    }),
  );
  const source = review + "/ao-" + size + ".png";
  await sharp({
    create: {
      width: size * 2,
      height: size * 2,
      channels: 3,
      background: "white",
    },
  })
    .composite(tiles)
    .png()
    .toFile(source);
  for (const quality of [100, 200]) {
    const file = "ao-" + size + "-" + quality + ".ktx2";
    execFileSync(
      encoder,
      [
        "-ktx2",
        "-linear",
        "-q",
        String(quality),
        "-file",
        source,
        "-output_file",
        review + "/" + file,
      ],
      { stdio: "pipe" },
    );
    const data = fs.readFileSync(review + "/" + file);
    if (data.readUInt32LE(44) !== 1 || data.readUInt32LE(20) !== size * 2)
      throw Error("Invalid ETC1S output");
    candidates.push({
      file,
      quality,
      size,
      bytes: data.length,
      vram: size * size * 2,
    });
  }
}
const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    "draco3d.encoder": await draco.createEncoderModule(),
    "draco3d.decoder": await draco.createDecoderModule(),
  });
const model = "tools/sources/tunnel_new_new.glb";
const doc = await io.read(model);
doc
  .createExtension(KHRDracoMeshCompression)
  .setRequired(true)
  .setEncoderOptions({
    quantizePosition: 16,
    quantizeNormal: 12,
    quantizeTexcoord: 14,
  });
const output = review + "/tunnel.glb";
await io.write(output, doc);
const decoded = await io.read(output);
const stats = (d) =>
  d
    .getRoot()
    .listMeshes()
    .flatMap((m) =>
      m
        .listPrimitives()
        .map((p) => [
          p.getIndices()?.getCount(),
          p.getAttribute("POSITION").getCount(),
          p.listSemantics(),
        ]),
    );
const tunnel = {
  before: bytes(model),
  after: bytes(output),
  source: stats(doc),
  decoded: stats(decoded),
};
const report = {
  maps: maps.map((f) => "/" + f),
  bytes: maps.reduce((n, f) => n + bytes(f), 0),
  vram: (4 * 1024 * 1024 * 4 * 4) / 3,
  candidates,
  tunnel,
};
fs.writeFileSync(review + "/metrics.json", JSON.stringify(report, null, 2));
console.log(report);
