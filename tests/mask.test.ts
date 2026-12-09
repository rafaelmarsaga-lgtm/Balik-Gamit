import { describe, expect, it } from "vitest";
import { maskPersonalData } from "@/lib/ai/mask";

describe("maskPersonalData", () => {
  it("masks PH mobile numbers", () => {
    expect(maskPersonalData("call 0917 123 4567 or +639171234567")).toBe("call [phone] or [phone]");
  });

  it("masks student numbers and long digit runs", () => {
    expect(maskPersonalData("ID no. 2023-01234 and 123456789")).toBe("ID no. [id-number] and [number]");
  });

  it("masks emails", () => {
    expect(maskPersonalData("owner email juan.dc@dnsc.edu.ph")).toContain("[email]");
  });

  it("masks names after English, Filipino and Bisaya cues", () => {
    expect(maskPersonalData("name: Juan Dela Cruz")).toBe("name: [name]");
    expect(maskPersonalData("wallet ni Maria Santos")).toBe("wallet ni [name]");
    expect(maskPersonalData("belongs to Pedro")).toBe("belongs to [name]");
  });

  it("keeps ordinary lowercase descriptions intact", () => {
    const text = "itom nga tumbler naay sticker kay nawala sa canteen";
    expect(maskPersonalData(text)).toBe(text);
  });

  it("keeps small numbers such as sizes and amounts", () => {
    expect(maskPersonalData("size 500 ml")).toBe("size 500 ml");
  });
});
