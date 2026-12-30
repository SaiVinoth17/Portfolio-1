import { CanvasTexture } from "three";

// Surface signs share the city's UVs in both the flyover and the interactive view.
export function citySigns() {
  const sheet = document.createElement("canvas");
  sheet.width = 3600;
  sheet.height = 1800;
  const ctx = sheet.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const mark = new Image();
  function sign(
    x: number, y: number, width: number, height: number,
    color: string, angle: number, text = "", ink = "#f7f8ed",
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const finish = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
    finish.addColorStop(0, color);
    finish.addColorStop(1, "#111c2c");
    ctx.fillStyle = finish;
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height / 2, width, height, height * .13);
    ctx.fill();
    ctx.strokeStyle = "#ffffff38";
    ctx.lineWidth = .6;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = "bold " + height * .68 + "px Arial";
    if (text) {
      ctx.fillText(text, 0, .4, width * .9);
    } else if (mark.naturalWidth) {
      const size = Math.min(width * .8, height * 1.1);
      ctx.drawImage(mark, -size / 2, -size * .39, size, size * .78);
    }
    ctx.restore();
  }

  sign(899, 464, 70, 14, "#31766a", 0, "AEVION STUDIO");
  sign(976, 157, 55, 10, "#a46178", 0, "House of Petalss");
  sign(439, 266, 35, 10, "#425e63", .36, "ParkAndWash");
  sign(606, 229, 31, 21, "#693925", -.37, "TREE CAFEE");
  sign(337, 570, 36, 11, "#42776c", -.33, "Nilgiris Explorers");
  sign(1466, 410, 61, 15, "#ba632d", .15, "MistWings Holidays");
  sign(1287, 518, 32, 10, "#414f62", .42, "ASTRA DEFENSE");
  sign(730, 544, 30, 16, "#637793", 0, "LF");
  sign(731, 565, 40, 10, "#43557b", .03, "LeadForge OS");
  sign(986, 364, 56, 9, "#3b7452", 0, "Aevion Terrarium");

  // Neutral facade panels cover the other tenant signs baked into the city.
  const panels = [
    [184, 60, 13, 8, .4], [201, 60, 21, 8, -.35], [709, 270, 14, 9, .3],
    [705, 172, 21, 9, -.4], [950, 158, 10, 10, .2], [1306, 289, 23, 7, .3],
    [193, 273, 17, 8, .42], [351, 420, 17, 7, .4], [1469, 432, 17, 5, -.1],
    [439, 540, 10, 9, .34], [466, 542, 10, 8, -.31],
    [582, 565, 25, 8, -.5], [573, 602, 20, 19, -.4],
    [1140, 645, 21, 20, -.4], [1407, 643, 15, 25, -.42],
    [1318, 704, 18, 15, .6], [1307, 737, 20, 7, .5], [1334, 736, 22, 7, -.55],
    [1321, 579, 26, 7, -.46], [566, 725, 9, 10, .25], [800, 49, 30, 9, -.41], [962, 37, 40, 9, .4],
    [209, 231, 29, 7, -.06], [336, 367, 46, 9, 0], [182, 350, 27, 8, 0],
    [709, 400, 31, 12, -.44], [684, 380, 47, 8, -.42],
    [749, 335, 22, 8, .46], [810, 356, 23, 8, -.4],
    [1134, 243, 15, 14, 0], [1111, 321, 30, 9, .38], [1103, 363, 25, 48, 0],
    [1205, 371, 27, 8, .35], [1182, 429, 19, 18, .32],
    [1188, 411, 20, 8, .32], [1420, 473, 21, 20, .3],
    [1518, 524, 36, 11, .25], [1149, 516, 34, 13, -.41],
    [648, 492, 23, 9, -.4], [640, 473, 32, 10, -.4],
    [723, 448, 23, 16, -.37], [638, 481, 21, 8, -.46],
    [816, 535, 42, 10, -.36], [828, 622, 33, 15, .2],
    [946, 582, 24, 10, -.31], [1016, 569, 32, 9, -.24],
    [1195, 627, 34, 13, .04], [1527, 616, 13, 18, 0],
    [1610, 710, 42, 11, -.62], [1021, 725, 26, 8, -.28],
    [804, 722, 14, 11, .36], [821, 722, 14, 11, -.36],
    [469, 791, 34, 12, -.55], [335, 890, 16, 14, .4],
  ];
  const texture = new CanvasTexture(sheet);
  function paintPanels() {
    for (const [x, y, width, height, angle] of panels) {
      sign(x, y, width, height, "#455468", angle);
    }
    texture.needsUpdate = true;
  }
  paintPanels();
  mark.onload = paintPanels;
  mark.src = "/projects/mark.png";
  texture.addEventListener("dispose", () => { mark.onload = null; });
  return texture;
}
