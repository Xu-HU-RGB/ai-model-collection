# ai模型集

面向中文用户的 AI 模型图鉴。应用支持搜索公司、模型、用途和别名，按场景与模态筛选，并在详情中查看优缺点、官方来源及 GitHub 社区经验；详情支持复制本页/原帖链接，配置了 `discussionUrl` 的模型可直接前往 GitHub 讨论区。

当前版本是可部署到 Cloudflare Pages 的静态 Web 应用，同时保留 AWS CDK 作为备选部署方案。产品文档中计划的 Tauri 原生壳仍属于后续阶段；这台 Windows 环境目前没有 Rust 工具链。

社区讨论由配套仓库承载：[Xu-HU-RGB/ai-model-notes](https://github.com/Xu-HU-RGB/ai-model-notes)。21 款模型各有一个实践帖，详情页的“前往 GitHub 讨论区”会直达对应帖子。

## 本地开发

```powershell
npm install
npm run dev
```

浏览器打开 `http://localhost:5173`。VS Code 中也已提供开发、构建、测试、CDK 合成和部署任务，可在“终端 → 运行任务”中选择。

## 验证

```powershell
npm run build
npm run test
npm run infra:install
npm run cdk:synth
```

## 部署到 Cloudflare Pages（推荐）

日常更新采用 Git 推送 + 平台自动构建：

1. 将仓库推送到 GitHub（首次需要）。
2. Cloudflare 控制台进入 Workers & Pages → Create → Pages → Connect to Git，选择对应仓库。
3. 构建配置：
   - Framework preset：`Vite`（或 None）
   - Build command：`npm run build`
   - Output directory：`dist`
   - Node version：`22`（项目自带 `.nvmrc`，也可在环境变量中设置 `NODE_VERSION=22`）
   - 环境变量、密钥：不需要
4. 首次构建完成后会得到 `*.pages.dev` 地址；可在 Custom domains 绑定自定义域名，HTTPS 证书由平台自动签发。
5. 安全响应头与静态资源缓存由 `public/_headers` 提供，Vite 构建时会复制为 `dist/_headers` 并生效，内容与 AWS CloudFront 方案保持一致（CSP、HSTS、点击劫持防护、`/assets/*` 长期缓存）。
6. 页面没有路径路由，只需普通静态托管；模型深链使用 `?model=<id>` 查询参数，不需要 SPA 回退规则。

日常更新流程：

```powershell
npm test
npm run build
git add .
git commit -m "更新模型资料"
git push
```

推送后平台自动重新构建并发布，通常一两分钟生效。需要回滚时，在 Pages 项目的 Deployments 中选择上一个成功版本。PR 会生成预览地址，可先验收再合并。

## 部署到 AWS（备选）

```powershell
npm run build
$env:CDK_DEFAULT_ACCOUNT = "229088739708"
$env:CDK_DEFAULT_REGION = "us-east-1"
npx cdk --app "npx tsx infra/bin/infra.ts" bootstrap aws://229088739708/us-east-1
npm run cdk:diff
npm run cdk:deploy
```

部署资源包括：

- 私有 S3 存储桶，启用默认加密、SSL 强制和版本控制。
- CloudFront 分发，使用 Origin Access Control 读取 S3。
- HTTPS 跳转、安全响应头、SPA 404 回退。
- 构建产物上传与 CloudFront 缓存失效。

`cdk-outputs.json` 会记录站点 URL、存储桶名和分发 ID。S3 与 CloudFront 可能产生少量 AWS 费用。

默认的 `*.cloudfront.net` 域名使用 CloudFront 默认证书，最低 TLS 版本固定为 TLSv1，无法通过 `minimumProtocolVersion` 提高。如需将最低 TLS 版本固定为 1.2，可为 CDK 提供 `domainName` 和位于 `us-east-1` 的 `certificateArn` 上下文：

```powershell
npx cdk --app "npx tsx infra/bin/infra.ts" deploy `
  -c domainName=models.example.com `
  -c certificateArn=arn:aws:acm:us-east-1:123456789012:certificate/example
```

## 社区讨论

- 仓库：<https://github.com/Xu-HU-RGB/ai-model-notes>
- 索引帖：<https://github.com/Xu-HU-RGB/ai-model-notes/discussions/23>
- 发帖规范：<https://github.com/Xu-HU-RGB/ai-model-notes/discussions/1>

分类沿用 GitHub 默认的 Announcements / Show and tell / Q&A / General；模型帖在 Show and tell，提问在 Q&A。`catalog.json` 中每个模型的 `discussionUrl` 指向对应帖子。讨论在系统浏览器中完成，应用不内嵌 GitHub 页面。

## 数据与内容边界

- 模型资料位于 `src/data/catalog.json`，当前包含 8 家公司、21 款已核实的正式条目，以及 52 条 GitHub 社区经验（每款 1–3 条）；资料最近核实于 2026-12-15。
- 2026-12-15 跟进更新：OpenAI 旗舰为 GPT-6.3 Astra（GPT-6.2 Sol 不变，6.3 Sol 尚未发布）；DeepSeek 的 `deepseek-flash` 指向 DeepSeek-V4.1-Flash-1214。
- 每家公司不超过 6 款；来源必须是 HTTPS。
- 社区经验逐条标注适用型号、来源类型和核实日期；没有合适资料时不展示占位内容。
- 简评是编辑选型建议，不代表独立横向跑分。
- 豆包、xAI、Mistral 的部分型号仍待补核，因此没有用猜测版本凑数。

## 安全与已知限制

- 站点是纯静态前端：没有后端、登录、用户数据写入、Cookie、`localStorage` 或运行时请求；模型数据随构建打包，只在浏览器内筛选。
- 生产响应头：Cloudflare Pages 由 `public/_headers` 注入，AWS 方案由 CloudFront 注入；内容一致，包括 CSP、HSTS（730 天）、X-Frame-Options `DENY`、Referrer-Policy、X-Content-Type-Options、Permissions-Policy、COOP/CORP；`X-XSS-Protection` 显式置 `0`。
- S3 存储桶为私有，仅允许 CloudFront OAC 通过 `AWS:SourceArn` 读取；启用默认加密、SSL 强制、版本控制和四类公网访问封锁。
- 默认 `*.cloudfront.net` 域名无法强制 TLS 1.2（见上节）；需要时绑定自有域名与 ACM 证书。
- 未开启 CloudFront/S3 访问日志和 AWS WAF；公开静态站可按需追加。
- 依赖审计：根项目 `npm audit` 为 0 漏洞；`infra` 有 1 个 low（`minimatch` ReDoS），只影响本地 CDK 构建，不进入前端产物。
- 凭据不写入仓库；GitHub token 只保存在本机，使用后应撤销。提交历史会公开作者信息，建议开启 GitHub 的 “Keep my email addresses private”。

## 目录

```text
src/                  React 应用与本地模型数据
public/               Cloudflare Pages 响应头等静态文件
infra/                AWS CDK 静态站点基础设施
.vscode/              VS Code 开发、构建和部署任务
codex.md              产品与实现决策文档
```
