import catalogJson from "../data/catalog.json";
import type {
  Catalog,
  CommunityExperience,
  Company,
  Modality,
  Model,
  Scenario,
} from "../types";

export const catalog = catalogJson as Catalog;

export const scenarioLabels: Record<Scenario, string> = {
  coding: "编程",
  reasoning: "推理",
  writing: "写作",
  research: "研究",
  office: "办公",
  agents: "智能体",
  multimodal: "多模态",
};

export const modalityLabels: Record<Modality, string> = {
  text: "文本",
  vision: "视觉理解",
  audio: "音频",
  image: "图像生成",
  video: "视频生成",
};

export interface ModelFilters {
  query: string;
  companyId: string;
  scenario: Scenario | "all";
  modality: Modality | "all";
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase("zh-CN");
}

export function filterModels(
  models: Model[],
  companies: Company[],
  filters: ModelFilters,
): Model[] {
  const companyById = new Map(companies.map((company) => [company.id, company]));
  const query = normalize(filters.query);

  return models.filter((model) => {
    const company = companyById.get(model.companyId);
    if (!company) return false;
    if (filters.companyId !== "all" && model.companyId !== filters.companyId) {
      return false;
    }
    if (filters.scenario !== "all" && !model.scenarios.includes(filters.scenario)) {
      return false;
    }
    if (filters.modality !== "all" && !model.modalities.includes(filters.modality)) {
      return false;
    }
    if (!query) return true;

    const searchable = [
      model.name,
      model.summary,
      company.name,
      ...company.aliases,
      ...model.aliases,
      ...model.scenarios.map((scenario) => scenarioLabels[scenario]),
      ...model.modalities.map((modality) => modalityLabels[modality]),
    ]
      .join(" ")
      .toLocaleLowerCase("zh-CN");

    return searchable.includes(query);
  });
}

export function getCompany(companyId: string): Company | undefined {
  return catalog.companies.find((company) => company.id === companyId);
}

export function getModel(modelId: string): Model | undefined {
  return catalog.models.find((model) => model.id === modelId);
}

export function getExperiences(modelId: string): CommunityExperience[] {
  return catalog.experiences.filter((experience) => experience.modelId === modelId);
}

export function isStale(verifiedAt: string, now = new Date()): boolean {
  const verified = new Date(`${verifiedAt}T00:00:00Z`);
  const ageMs = now.getTime() - verified.getTime();
  return ageMs > 30 * 24 * 60 * 60 * 1000;
}
