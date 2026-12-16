import { useEffect, useMemo, useRef, useState } from "react";
import {
  catalog,
  filterModels,
  getCompany,
  getExperiences,
  getModel,
  isStale,
  modalityLabels,
  scenarioLabels,
} from "./lib/catalog";
import type { Modality, Model, Scenario } from "./types";

const scenarios = Object.entries(scenarioLabels) as [Scenario, string][];
const modalities = Object.entries(modalityLabels) as [Modality, string][];

const MODEL_PARAM = "model";

function readModelIdFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(MODEL_PARAM);
}

function writeModelIdToUrl(modelId: string | null) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (modelId) {
    url.searchParams.set(MODEL_PARAM, modelId);
  } else {
    url.searchParams.delete(MODEL_PARAM);
  }
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

function buildShareUrl(modelId: string): string {
  if (typeof window === "undefined") return `?${MODEL_PARAM}=${modelId}`;
  const url = new URL(window.location.href);
  url.hash = "";
  url.searchParams.set(MODEL_PARAM, modelId);
  return url.toString();
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 非安全上下文或权限被拒时回退到 execCommand。
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  } finally {
    textarea.remove();
  }
  return ok;
}

function CopyButton({
  text,
  label,
  className = "button button--quiet",
}: {
  text: string;
  label: string;
  className?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleCopy = async () => {
    let ok = false;
    try {
      ok = await copyToClipboard(text);
    } catch {
      ok = false;
    }
    setStatus(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("idle"), 2000);
  };

  return (
    <button
      className={className}
      onClick={handleCopy}
      type="button"
    >
      {status === "copied" ? "已复制" : status === "failed" ? "复制失败" : label}
      <span aria-live="polite" className="sr-only">
        {status === "copied"
          ? "链接已复制到剪贴板"
          : status === "failed"
            ? "复制失败，请手动选择链接复制"
            : ""}
      </span>
    </button>
  );
}

function ExternalLink({
  href,
  children,
  className = "text-link",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

function ModelCard({
  model,
  onOpen,
}: {
  model: Model;
  onOpen: (model: Model, trigger: HTMLElement) => void;
}) {
  const company = getCompany(model.companyId);

  return (
    <article className="model-card">
      <div className="model-card__top">
        <div>
          <p className="eyebrow">{company?.name}</p>
          <h3>{model.name}</h3>
        </div>
        {model.availability === "preview" && (
          <span className="status status--preview">预览</span>
        )}
      </div>
      <p className="model-summary">{model.summary}</p>
      <div className="tag-row" aria-label="适用场景">
        {model.scenarios.slice(0, 3).map((scenario) => (
          <span className="tag" key={scenario}>
            {scenarioLabels[scenario]}
          </span>
        ))}
      </div>
      <dl className="quick-facts">
        <div>
          <dt>适合</dt>
          <dd>{model.pros[0]}</dd>
        </div>
        <div>
          <dt>留意</dt>
          <dd>{model.cons[0]}</dd>
        </div>
      </dl>
      <div className="model-card__footer">
        <span className="verified">核实于 {model.verifiedAt}</span>
        <button
          className="button button--quiet"
          onClick={(event) => onOpen(model, event.currentTarget)}
        >
          查看详情
        </button>
      </div>
    </article>
  );
}

function ModelDialog({
  model,
  onClose,
}: {
  model: Model | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (model && !dialog.open) {
      dialog.showModal();
    } else if (!model && dialog.open) {
      dialog.close();
    }
  }, [model]);

  const company = model ? getCompany(model.companyId) : undefined;
  const experiences = model ? getExperiences(model.id) : [];
  const stale = model ? isStale(model.verifiedAt) : false;
  const shareUrl = model ? buildShareUrl(model.id) : "";

  return (
    <dialog
      aria-labelledby="model-dialog-title"
      className="model-dialog"
      onCancel={onClose}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      ref={dialogRef}
    >
      {model && (
        <div className="dialog-surface">
          <header className="dialog-header">
            <div>
              <p className="eyebrow">{company?.name}</p>
              <h2 id="model-dialog-title">{model.name}</h2>
              <p className="dialog-summary">{model.summary}</p>
            </div>
            <button
              aria-label="关闭模型详情"
              className="icon-button"
              onClick={onClose}
              type="button"
            >
              ×
            </button>
          </header>

          <div className="dialog-content">
            {stale && (
              <p className="notice notice--warning">
                这份资料已超过 30 天未复核，模型能力或开放渠道可能已经变化。
              </p>
            )}
            <section>
              <h3>强项与模态</h3>
              <div className="tag-row">
                {model.scenarios.map((scenario) => (
                  <span className="tag tag--strong" key={scenario}>
                    {scenarioLabels[scenario]}
                  </span>
                ))}
                {model.modalities.map((modality) => (
                  <span className="tag" key={modality}>
                    {modalityLabels[modality]}
                  </span>
                ))}
              </div>
            </section>

            <div className="evaluation-grid">
              <section className="evaluation evaluation--pros">
                <h3>优点</h3>
                <ul>
                  {model.pros.map((pro) => (
                    <li key={pro}>{pro}</li>
                  ))}
                </ul>
              </section>
              <section className="evaluation evaluation--cons">
                <h3>局限</h3>
                <ul>
                  {model.cons.map((con) => (
                    <li key={con}>{con}</li>
                  ))}
                </ul>
              </section>
            </div>

            <section>
              <h3>官方入口与依据</h3>
              <p className="section-note">
                这里提供资料导航，不在应用内调用模型。具体权益以访问时的官方说明为准。
              </p>
              <div className="link-stack">
                <ExternalLink href={model.officialUrl}>前往官方页面</ExternalLink>
                {model.sources.map((source) => (
                  <ExternalLink href={source.url} key={source.url}>
                    来源：{source.title}
                  </ExternalLink>
                ))}
              </div>
            </section>

            <section className="community-section">
              <div className="section-title-row">
                <div>
                  <h3>GitHub 社区经验</h3>
                  <p className="section-note">社区观点，非官方结论。</p>
                </div>
                <span className="count-badge">{experiences.length} 条已核实</span>
              </div>
              {experiences.length === 0 ? (
                <div className="empty-community">
                  <strong>暂无已核实的 GitHub 社区经验</strong>
                  <p>
                    我们没有为这个型号找到与版本明确匹配、可以追溯的真实帖子，因此不会用占位链接凑数。
                    {!model.discussionUrl &&
                      "社区讨论入口仍在筹备中，开放后会在这里提供。"}
                  </p>
                </div>
              ) : (
                <div className="experience-list">
                  {experiences.map((experience) => (
                    <article className="experience" key={experience.id}>
                      <p className="eyebrow">{experience.kind}</p>
                      <h4>{experience.title}</h4>
                      <p>{experience.summary}</p>
                      <p className="experience-meta">
                        适用：{experience.appliesTo} · 核实于 {experience.verifiedAt}
                      </p>
                      <div className="experience-actions">
                        <ExternalLink href={experience.url}>查看 GitHub 原帖</ExternalLink>
                        <CopyButton
                          className="text-button"
                          label="复制原帖链接"
                          text={experience.url}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="share-section">
              <div className="section-title-row">
                <div>
                  <h3>分享与讨论</h3>
                  <p className="section-note">
                    复制本页链接可以直接分享这款模型的介绍和已核实经验。
                  </p>
                </div>
              </div>
              <div className="share-actions">
                <CopyButton
                  className="button button--secondary"
                  label="复制本页链接"
                  text={shareUrl}
                />
                {model.discussionUrl ? (
                  <ExternalLink
                    className="button button--secondary"
                    href={model.discussionUrl}
                  >
                    前往 GitHub 讨论区
                  </ExternalLink>
                ) : (
                  <span className="section-note">讨论区投稿入口筹备中。</span>
                )}
              </div>
            </section>

            <footer className="dialog-footer">
              <span>资料核实日期：{model.verifiedAt}</span>
              <ExternalLink href={model.officialUrl}>打开官方入口</ExternalLink>
            </footer>
          </div>
        </div>
      )}
    </dialog>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [companyId, setCompanyId] = useState("all");
  const [scenario, setScenario] = useState<Scenario | "all">("all");
  const [modality, setModality] = useState<Modality | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(readModelIdFromUrl);
  const triggerRef = useRef<HTMLElement | null>(null);

  const selectedModel = useMemo(
    () => (selectedId ? getModel(selectedId) ?? null : null),
    [selectedId],
  );

  useEffect(() => {
    if (selectedId && !selectedModel) {
      setSelectedId(null);
      writeModelIdToUrl(null);
    }
  }, [selectedId, selectedModel]);

  useEffect(() => {
    const syncFromUrl = () => setSelectedId(readModelIdFromUrl());
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const openModel = (model: Model, trigger?: HTMLElement) => {
    triggerRef.current = trigger ?? null;
    setSelectedId(model.id);
    writeModelIdToUrl(model.id);
  };

  const closeModel = () => {
    setSelectedId(null);
    writeModelIdToUrl(null);
    const trigger = triggerRef.current;
    window.requestAnimationFrame(() => trigger?.focus());
  };

  const filteredModels = useMemo(
    () =>
      filterModels(catalog.models, catalog.companies, {
        query,
        companyId,
        scenario,
        modality,
      }),
    [query, companyId, scenario, modality],
  );

  const groupedModels = useMemo(() => {
    return catalog.companies
      .map((company) => ({
        company,
        models: filteredModels
          .filter((model) => model.companyId === company.id)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      }))
      .filter((group) => group.models.length > 0);
  }, [filteredModels]);

  const activeFilterCount = [
    query !== "",
    companyId !== "all",
    scenario !== "all",
    modality !== "all",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setQuery("");
    setCompanyId("all");
    setScenario("all");
    setModality("all");
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">MODEL FIELD GUIDE</p>
          <h1>AI 模型集</h1>
          <p className="hero-description">
            按公司和场景快速查找主流模型，先看定位与取舍，再前往官方入口。
          </p>
        </div>
        <div className="hero-stats" aria-label="目录概况">
          <div>
            <strong>{catalog.models.length}</strong>
            <span>款模型</span>
          </div>
          <div>
            <strong>{catalog.companies.length}</strong>
            <span>家公司</span>
          </div>
          <div>
            <strong>{catalog.experiences.length}</strong>
            <span>条经验</span>
          </div>
          <div>
            <strong>{catalog.updatedAt.slice(5)}</strong>
            <span>最近复核</span>
          </div>
        </div>
      </header>

      <section className="search-panel" aria-label="搜索与筛选">
        <label className="search-box">
          <span className="sr-only">搜索模型、公司、用途或别名</span>
          <span aria-hidden="true" className="search-icon">
            ⌕
          </span>
          <input
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索模型、公司、用途或别名…"
            type="search"
            value={query}
          />
        </label>
        <label className="select-control">
          <span>场景</span>
          <select
            onChange={(event) =>
              setScenario(event.target.value as Scenario | "all")
            }
            value={scenario}
          >
            <option value="all">全部场景</option>
            {scenarios.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="select-control">
          <span>模态</span>
          <select
            onChange={(event) =>
              setModality(event.target.value as Modality | "all")
            }
            value={modality}
          >
            <option value="all">全部模态</option>
            {modalities.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="button button--secondary"
          disabled={activeFilterCount === 0}
          onClick={clearFilters}
          type="button"
        >
          清空筛选
        </button>
      </section>

      <div className="content-layout">
        <aside className="company-nav" aria-label="公司筛选">
          <div className="company-nav__title">
            <span>公司</span>
            <span>{catalog.companies.length}</span>
          </div>
          <button
            aria-pressed={companyId === "all"}
            className={companyId === "all" ? "is-active" : ""}
            onClick={() => setCompanyId("all")}
            type="button"
          >
            <span>全部厂商</span>
            <small>{catalog.models.length}</small>
          </button>
          {catalog.companies.map((company) => {
            const count = catalog.models.filter(
              (model) => model.companyId === company.id,
            ).length;
            return (
              <button
                aria-pressed={companyId === company.id}
                className={companyId === company.id ? "is-active" : ""}
                key={company.id}
                onClick={() => setCompanyId(company.id)}
                type="button"
              >
                <span>{company.name}</span>
                <small>{count}</small>
              </button>
            );
          })}
          <div className="company-nav__note">
            豆包、xAI 与 Mistral 的部分型号仍待官方资料补核，未用猜测内容填充。
          </div>
        </aside>

        <main>
          <div className="results-header">
            <div>
              <h2>{companyId === "all" ? "全部模型" : getCompany(companyId)?.name}</h2>
              <p role="status">
                找到 <strong>{filteredModels.length}</strong> 款模型
                {activeFilterCount > 0 && ` · ${activeFilterCount} 项筛选生效`}
              </p>
            </div>
            <p className="data-note">
              名称与定位依据已记录官方来源；简评是编辑选型建议，不是独立跑分。
            </p>
          </div>

          {groupedModels.length === 0 ? (
            <section className="empty-results">
              <span aria-hidden="true">⌕</span>
              <h2>没有找到匹配模型</h2>
              <p>试试缩短关键词，或清空公司、场景和模态筛选。</p>
              <button className="button" onClick={clearFilters} type="button">
                清空全部筛选
              </button>
            </section>
          ) : (
            <div className="model-groups">
              {groupedModels.map(({ company, models }) => (
                <section className="model-group" key={company.id}>
                  <div className="group-heading">
                    <h2>{company.name}</h2>
                    <span>{models.length} 款</span>
                  </div>
                  <div className="model-grid">
                    {models.map((model) => (
                      <ModelCard
                        key={model.id}
                        model={model}
                        onOpen={openModel}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      </div>

      <footer className="site-footer">
        <p>
          ai模型集 · 资料核实于 {catalog.updatedAt} · 模型可用性、价格与权益请以官方最新说明为准
        </p>
        <p>社区经验会明确标注来源与适用版本；没有可靠资料时保持空状态。</p>
      </footer>

      <ModelDialog model={selectedModel} onClose={closeModel} />
    </div>
  );
}
