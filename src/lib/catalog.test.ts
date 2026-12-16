import { describe, expect, it } from "vitest";
import { catalog, filterModels, getModel } from "./catalog";

describe("catalog integrity", () => {
  it("uses unique company and model ids", () => {
    const companyIds = catalog.companies.map((company) => company.id);
    const modelIds = catalog.models.map((model) => model.id);
    expect(new Set(companyIds).size).toBe(companyIds.length);
    expect(new Set(modelIds).size).toBe(modelIds.length);
  });

  it("keeps no more than six models per company", () => {
    for (const company of catalog.companies) {
      const count = catalog.models.filter(
        (model) => model.companyId === company.id,
      ).length;
      expect(count, company.name).toBeLessThanOrEqual(6);
    }
  });

  it("requires complete formal records and HTTPS sources", () => {
    const companyIds = new Set(catalog.companies.map((company) => company.id));
    for (const model of catalog.models) {
      expect(companyIds.has(model.companyId), model.id).toBe(true);
      expect(model.pros.length, model.id).toBeGreaterThan(0);
      expect(model.cons.length, model.id).toBeGreaterThan(0);
      expect(model.sources.length, model.id).toBeGreaterThan(0);
      expect(model.officialUrl, model.id).toMatch(/^https:\/\//);
      expect(model.sources.every((source) => source.url.startsWith("https://"))).toBe(
        true,
      );
      expect(Number.isNaN(Date.parse(model.verifiedAt)), model.id).toBe(false);
    }
  });

  it("only links community entries to existing models and GitHub HTTPS URLs", () => {
    const modelIds = new Set(catalog.models.map((model) => model.id));
    for (const experience of catalog.experiences) {
      expect(modelIds.has(experience.modelId), experience.id).toBe(true);
      const url = new URL(experience.url);
      expect(url.protocol).toBe("https:");
      expect(url.hostname).toBe("github.com");
    }
  });

  it("keeps community entries traceable and within limits", () => {
    const experienceIds = catalog.experiences.map((experience) => experience.id);
    const urls = catalog.experiences.map((experience) => experience.url);
    expect(new Set(experienceIds).size).toBe(experienceIds.length);
    expect(new Set(urls).size).toBe(urls.length);

    for (const model of catalog.models) {
      const owned = catalog.experiences.filter(
        (experience) => experience.modelId === model.id,
      );
      expect(owned.length, model.id).toBeLessThanOrEqual(3);
      for (const experience of owned) {
        expect(experience.appliesTo.trim().length, experience.id).toBeGreaterThan(0);
        expect(experience.summary.trim().length, experience.id).toBeGreaterThan(20);
        expect(
          Number.isNaN(Date.parse(experience.verifiedAt)),
          experience.id,
        ).toBe(false);
      }
    }
  });

  it("validates optional discussion links", () => {
    for (const model of catalog.models) {
      if (!model.discussionUrl) continue;
      const url = new URL(model.discussionUrl);
      expect(url.protocol, model.id).toBe("https:");
      expect(url.hostname, model.id).toBe("github.com");
    }
  });

  it("looks models up by id", () => {
    expect(getModel("qwen4-max")?.name).toBe("Qwen4-Max");
    expect(getModel("missing-model")).toBeUndefined();
  });
});

describe("search and filters", () => {
  it("searches Chinese scenarios and English model aliases", () => {
    const coding = filterModels(catalog.models, catalog.companies, {
      query: "编程",
      companyId: "all",
      scenario: "all",
      modality: "all",
    });
    expect(coding.length).toBeGreaterThan(0);
    expect(coding.every((model) => model.scenarios.includes("coding"))).toBe(true);

    const deepseek = filterModels(catalog.models, catalog.companies, {
      query: "DEEPSEEK-FLASH",
      companyId: "all",
      scenario: "all",
      modality: "all",
    });
    expect(deepseek.map((model) => model.id)).toContain("deepseek-v4-1-flash");
  });

  it("intersects company, scenario, and modality filters", () => {
    const results = filterModels(catalog.models, catalog.companies, {
      query: "",
      companyId: "qwen",
      scenario: "coding",
      modality: "vision",
    });
    expect(results.map((model) => model.id)).toEqual([
      "qwen4-max",
      "qwen3-7-plus",
    ]);
  });
});
