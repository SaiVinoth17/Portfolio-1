import sharp from "sharp";
import { Color } from "three";

// Integrate diffuse irradiance into a normal-space light probe. Moving folds
// sample it by surface direction. Alpha stores the unoccluded key light.
const size = 128;
const ground = new Color(0xaccde2).toArray();
const pixels = Buffer.alloc(size * size * 4);
for (let y = 0; y < size; y++) {
  const hemisphere = y / (size - 1);
  for (let x = 0; x < size; x++) {
    const offset = 4 * (y * size + x);
    ground.forEach((bounce, c) => {
      pixels[offset + c] = Math.round(
        ((255 * 2.6) / Math.PI) * (bounce + (1 - bounce) * hemisphere),
      );
    });
    pixels[offset + 3] = Math.round((((255 * 2.1) / Math.PI) * x) / (size - 1));
  }
}
await sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
  .png({ adaptiveFiltering: true, compressionLevel: 9 })
  .toFile("public/reference/assets/textures/paper-light.png");
