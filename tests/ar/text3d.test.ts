import { readFileSync } from "node:fs";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { describe, expect, it } from "vitest";
import { textMeshes } from "../../lib/ar/text3d";
import { demoExperiences } from "../../lib/experiences/demo";

const font = new FontLoader().parse(JSON.parse(readFileSync("public/fonts/droid_sans_bold.typeface.json", "utf8")));
const colour = (m: ReturnType<typeof textMeshes>[number]) => `#${m.material.color.getHexString()}`;

describe("textMeshes", () => {
  it.each(demoExperiences.map((e) => [e.code, e] as const))("%s gets one mesh per text element, in its colour", (_, e) => {
    const meshes = textMeshes(e.texts, font);
    expect(meshes.map(colour)).toEqual(e.texts.map((t) => t.color));
  });

  it("follows a colour change in the data", () => {
    const [text] = demoExperiences[0].texts;
    expect(colour(textMeshes([{ ...text, color: "#3366ff" }], font)[0])).toBe("#3366ff");
  });
});
