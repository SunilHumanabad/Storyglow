import { describe, expect, it } from "vitest";
import { demoExperiences } from "../../lib/experiences/demo";
import { experienceBodySchema } from "../../lib/experiences/schema";

const [demo] = demoExperiences;
const { code, ...body } = demo; // a stored body never carries the code
const text = body.texts[0];
const reveal = body.reveals[0];
const valid = (b: unknown) => experienceBodySchema.safeParse(b).success;

describe("experience body schema", () => {
  it.each(demoExperiences.map(({ code: c, ...b }) => [c, b] as const))("accepts demo %s unchanged", (_, b) => {
    expect(experienceBodySchema.parse(b)).toEqual(b);
  });

  it("accepts the editor's optional fields", () => {
    expect(valid({ ...body, texts: [{ ...text, font: "serif", hidden: true }], reveals: [{ ...reveal, label: "Open", rotation: 15, hidden: false }] })).toBe(true);
  });

  it("rejects a body without a known frame setup", () => {
    const { setup, ...noSetup } = body;
    expect(valid(noSetup)).toBe(false);
    expect(valid({ ...body, setup: { ...setup, size: "30x40" } })).toBe(false);
  });

  it("rejects a body that carries a code", () => {
    expect(valid({ ...body, code })).toBe(false);
  });

  it("rejects an unknown font", () => {
    expect(valid({ ...body, texts: [{ ...text, font: "comic" }] })).toBe(false);
  });

  it("rejects a negative text size", () => {
    expect(valid({ ...body, texts: [{ ...text, size: -4 }] })).toBe(false);
  });

  it("rejects a colour that is not #rrggbb", () => {
    expect(valid({ ...body, texts: [{ ...text, color: "red;</style><script>alert(1)</script>" }] })).toBe(false);
    expect(valid({ ...body, texts: [{ ...text, color: "#ffcf7" }] })).toBe(false);
  });

  it("rejects a YouTube ID that is not 11 URL-safe characters", () => {
    expect(valid({ ...body, video: { youtubeId: "aqz-KE-bpKQ&list=x" } })).toBe(false);
  });
});
