import {
  darkShadows,
  shadows,
  typography,
} from "@/theme/tokens";

describe("theme tokens", () => {
  it("keeps exact variable weights while providing supported fallbacks", () => {
    expect(typography.display).toMatchObject({
      fontWeight: "700",
      fontVariationSettings: { wght: 760 },
    });
    expect(typography.label).toMatchObject({
      fontWeight: "600",
      fontVariationSettings: { wght: 650 },
    });
  });

  it("uses black transparent shadows in dark mode", () => {
    expect(shadows.card.shadowColor).toBe("#143C32");
    expect(darkShadows.card.shadowColor).toBe("#000000");
    expect(darkShadows.sheet.shadowColor).toBe("#000000");
  });
});
