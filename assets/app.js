const GITHUB_USER = "convee";
const ROOT_REPOSITORY = `${GITHUB_USER}.github.io`;
const API_URL = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&type=owner&sort=updated`;

const fallbackProjects = [
  {
    name: "daily-content-archive",
    title: "AI 与科技每日归档",
    description: "连续收集 Hacker News、X / Twitter、Reddit 与 Product Hunt 的帖子和高价值评论，并保留可追溯来源。",
    tags: ["AI", "内容归档", "每日更新"],
    primaryLabel: "浏览每日归档",
    secondaryLabel: "GitHub 源码",
    order: 1,
    curated: true,
    html_url: "https://github.com/convee/daily-content-archive",
    pushed_at: "2026-08-26T15:23:40Z",
    updated_at: "2026-08-26T13:11:47Z",
  },
  {
    name: "kids-games",
    title: "小小游戏乐园",
    description: "给 7 岁小朋友做的 H5 小游戏合集：6 个单文件零依赖游戏，浏览器直接玩",
    tags: ["H5", "零依赖", "亲子"],
    primaryLabel: "开始玩",
    secondaryLabel: "GitHub 源码",
    order: 2,
    curated: true,
    html_url: "https://github.com/convee/kids-games",
    pushed_at: "2026-08-10T06:05:06Z",
    updated_at: "2026-08-19T11:41:53Z",
  },
  {
    name: "goblog",
    title: "Go Markdown Blog",
    description: "使用 Go、MySQL 和服务端模板实现的轻量 Markdown 博客系统，包含内容管理、搜索与安全后台。",
    tags: ["Go", "MySQL", "Markdown"],
    primaryLabel: "查看 goblog 源码",
    order: 3,
    curated: true,
    sourceOnly: true,
    status: "开源",
    project_url: "https://github.com/convee/goblog",
    html_url: "https://github.com/convee/goblog",
    pushed_at: "2026-08-18T21:34:29Z",
    updated_at: "2026-08-12T06:07:03Z",
  },
];

const projectList = document.querySelector("#project-list");
const projectTemplate = document.querySelector("#project-template");
const syncStatus = document.querySelector("#sync-status");
const syncStatusText = document.querySelector("#sync-status-text");
const currentYear = document.querySelector("#current-year");
const projectCountLabels = document.querySelectorAll("[data-project-count]");
const structuredData = document.querySelector("#structured-data");

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function projectPath(name) {
  return `/${encodeURIComponent(name)}/`;
}

function projectUrl(project) {
  return project.project_url || projectPath(project.name);
}

function publishedTitle(rawTitle, fallback) {
  const title = rawTitle?.split(/\s+[·|—–]\s+/u)[0]?.trim();
  return title || fallback;
}

async function enrichPublishedMetadata(project) {
  if (project.curated) return project;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(projectPath(project.name), {
      headers: { Accept: "text/html" },
      signal: controller.signal,
    });

    if (!response.ok) return project;

    const documentText = await response.text();
    const publishedDocument = new DOMParser().parseFromString(documentText, "text/html");
    const description = publishedDocument.querySelector('meta[name="description"]')?.content?.trim();

    return {
      ...project,
      title: publishedTitle(publishedDocument.title, project.name),
      description: description || project.description,
    };
  } catch {
    return project;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function createProjectCard(project) {
  const fragment = projectTemplate.content.cloneNode(true);
  const primaryAction = fragment.querySelector(".project-action-primary");
  const sourceAction = fragment.querySelector(".project-action-secondary");
  const tags = fragment.querySelector(".project-tags");
  const time = fragment.querySelector("time");
  const updatedAt = new Date(project.pushed_at || project.updated_at);

  fragment.querySelector(".project-repository").textContent = project.name;
  const status = fragment.querySelector(".project-status");
  status.lastChild.textContent = project.status || "在线";
  status.dataset.kind = project.sourceOnly ? "source" : "live";
  fragment.querySelector(".project-title").textContent = project.title || project.name;
  fragment.querySelector(".project-description").textContent = project.description || "A project published with GitHub Pages.";
  const projectTags = project.tags || [];
  tags.replaceChildren(...projectTags.map((tag) => {
    const item = document.createElement("li");
    item.textContent = tag;
    return item;
  }));
  if (!projectTags.length) tags.remove();
  primaryAction.href = projectUrl(project);
  primaryAction.firstChild.textContent = `${project.primaryLabel || "打开项目"}\n                `;
  primaryAction.setAttribute("aria-label", `打开 ${project.title || project.name}`);
  if (project.sourceOnly) {
    primaryAction.target = "_blank";
    primaryAction.rel = "noopener noreferrer";
    primaryAction.setAttribute("aria-label", `查看 ${project.title || project.name}（新窗口）`);
    primaryAction.querySelector("path").setAttribute("d", "M5 15 15 5M7 5h8v8");
    fragment.querySelector(".card-actions").dataset.count = "1";
    sourceAction.remove();
  } else {
    sourceAction.firstChild.textContent = `${project.secondaryLabel || "查看源码"}\n                `;
    sourceAction.href = project.html_url;
    sourceAction.setAttribute("aria-label", `查看 ${project.title || project.name} 源码（新窗口）`);
  }
  time.dateTime = Number.isNaN(updatedAt.getTime()) ? "" : updatedAt.toISOString().slice(0, 10);
  time.textContent = Number.isNaN(updatedAt.getTime()) ? "持续更新" : dateFormatter.format(updatedAt).replaceAll("/", ".");

  return fragment;
}

function updateStructuredData(projects) {
  if (!structuredData) return;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://convee.cn/#website",
        url: "https://convee.cn/",
        name: "Convee",
        alternateName: "柚子吧",
        description: "柚子吧（Convee）的公开项目集，收录可直接体验的工具、内容实验与独立作品。",
        inLanguage: "zh-CN",
        isAccessibleForFree: true,
        image: { "@id": "https://convee.cn/#primaryimage" },
        publisher: { "@id": "https://convee.cn/#creator" },
      },
      {
        "@type": "ImageObject",
        "@id": "https://convee.cn/#primaryimage",
        url: "https://convee.cn/assets/og-image.png",
        contentUrl: "https://convee.cn/assets/og-image.png",
        width: 1200,
        height: 630,
        caption: "Convee — Build in Public 项目集",
      },
      {
        "@type": "Person",
        "@id": "https://convee.cn/#creator",
        name: "柚子吧",
        alternateName: "Convee",
        url: "https://convee.cn/",
        sameAs: ["https://github.com/convee"],
      },
      {
        "@type": "ItemList",
        "@id": "https://convee.cn/#projects",
        name: "Convee 公开项目",
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: new URL(projectUrl(project), window.location.origin).href,
          name: project.title || project.name,
        })),
      },
    ],
  };

  structuredData.textContent = JSON.stringify(graph);
}

function renderProjects(projects) {
  projectCountLabels.forEach((label) => { label.textContent = projects.length; });
  updateStructuredData(projects);

  if (!projects.length) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent = "暂时没有发现公开的 GitHub Pages 项目。";
    projectList.replaceChildren(emptyState);
    projectList.setAttribute("aria-busy", "false");
    return;
  }

  const cards = projects.map(createProjectCard);
  projectList.replaceChildren(...cards);
  projectList.setAttribute("aria-busy", "false");
}

function setStatus(state, message) {
  syncStatus.dataset.state = state;
  syncStatusText.textContent = message;
}

async function discoverProjects() {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(API_URL, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`GitHub API responded with ${response.status}`);
    }

    const repositories = await response.json();
    const discoveredProjects = repositories
      .filter((repository) => (
        repository.has_pages || fallbackProjects.some((project) => project.name === repository.name)
      ) && repository.name !== ROOT_REPOSITORY)
      .map((repository) => ({
        ...repository,
        ...fallbackProjects.find((project) => project.name === repository.name),
        html_url: repository.html_url,
        pushed_at: repository.pushed_at,
        updated_at: repository.updated_at,
      }))
      .sort((left, right) => (
        (left.order ?? 1000) - (right.order ?? 1000)
        || new Date(right.pushed_at || right.updated_at) - new Date(left.pushed_at || left.updated_at)
      ));
    const projects = await Promise.all(discoveredProjects.map(enrichPublishedMetadata));

    renderProjects(projects);
    setStatus("ready", `已同步 GitHub · ${projects.length} 个项目`);
  } catch (error) {
    renderProjects(fallbackProjects);
    setStatus("fallback", `${fallbackProjects.length} 个项目 · 显示最近目录`);
    console.warn("Project discovery fell back to the embedded directory.", error);
  } finally {
    window.clearTimeout(timeoutId);
  }
}

currentYear.textContent = new Date().getFullYear();
discoverProjects();
