export type Availability = "available" | "preview";

export type Scenario =
  | "coding"
  | "reasoning"
  | "writing"
  | "research"
  | "office"
  | "agents"
  | "multimodal";

export type Modality = "text" | "vision" | "audio" | "image" | "video";

export interface Company {
  id: string;
  name: string;
  aliases: string[];
  sortOrder: number;
}

export interface Source {
  title: string;
  url: string;
}

export interface Model {
  id: string;
  companyId: string;
  name: string;
  aliases: string[];
  summary: string;
  scenarios: Scenario[];
  modalities: Modality[];
  pros: string[];
  cons: string[];
  officialUrl: string;
  /** 官方 GitHub 讨论区/投稿入口；未配置时界面隐藏入口。 */
  discussionUrl?: string;
  sources: Source[];
  verifiedAt: string;
  availability: Availability;
  sortOrder: number;
}

export interface CommunityExperience {
  id: string;
  modelId: string;
  title: string;
  url: string;
  kind: "project" | "experience" | "issue" | "discussion";
  summary: string;
  appliesTo: string;
  verifiedAt: string;
}

export interface Catalog {
  schemaVersion: number;
  updatedAt: string;
  companies: Company[];
  models: Model[];
  experiences: CommunityExperience[];
}
