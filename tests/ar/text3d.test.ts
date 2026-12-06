import { readFileSync } from "node:fs";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { describe, expect, it } from "vitest";
import { textMeshes } from "../../lib/ar/text3d";
import { demoExperiences } from "../../lib/experiences/demo";

const load = (file: string) => new FontLoader().parse(JSON.parse(readFileSync(`public/fonts/${file}`, "utf8")));
const fonts = { sans: load("droid_sans_bold.typeface.json"), serif: load("droid_serif_bold.typeface.json") };
const colour = (m: ReturnType<typeof textMeshes>[number]) => `#${m.material.color.getHexString()}`;
const [text] = demoExperiences[0].texts;

describe("textMeshes", () => {
  it.each(demoExperiences.map((e) => [e.code, e] as const))("%s gets one mesh per text element, in its colour", (_, e) => {
    const meshes = textMeshes(e.texts, fonts);
    expect(meshes.map(colour)).toEqual(e.texts.map((t) => t.color));
  });

  it("follows a colour change in the data", () => {
    expect(colour(textMeshes([{ ...text, color: "#3366ff" }], fonts)[0])).toBe("#3366ff");
  });

  it("makes no mesh for a hidden text element", () => {
    expect(textMeshes([{ ...text, hidden: true }, text], fonts)).toHaveLength(1);
  });

  it("draws each text in its own font, sans when none is set", () => {
    const [serif, plain] = textMeshes([{ ...text, font: "serif" }, text], fonts);
    expect(serif.geometry.parameters.options.font).toBe(fonts.serif);
    expect(plain.geometry.parameters.options.font).toBe(fonts.sans);
  });
});
