const GITHUB_USER = "convee";
const ROOT_REPOSITORY = `${GITHUB_USER}.github.io`;
const API_URL = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&type=owner&sort=updated`;

const fallbackProjects = [
  {
    name: "daily-content-archive",
    description: "Cross-platform daily content archive with continuous, source-traceable collection",
    language: "Python",
    updated_at: "2026-08-26T13:11:47Z",
  },
  {
    name: "kids-games",
    description: "给 7 岁小朋友做的 H5 小游戏合集：6 个单文件零依赖游戏，浏览器直接玩",
    language: "HTML",
    updated_at: "2026-08-19T11:41:53Z",
  },
];

const projectList = document.querySelector("#project-list");
const projectTemplate = document.querySelector("#project-template");
const syncStatus = document.querySelector("#sync-status");
const currentYear = document.querySelector("#current-year");

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "short",
});

function projectPath(name) {
  return `/${encodeURIComponent(name)}/`;
}

function createProjectCard(project, index) {
  const fragment = projectTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".project-card");
  const link = fragment.querySelector(".project-link");
  const time = fragment.querySelector("time");
  const updatedAt = new Date(project.updated_at);

  fragment.querySelector(".project-number").textContent = String(index + 1).padStart(2, "0");
  fragment.querySelector(".project-language").textContent = project.language || "Web";
  fragment.querySelector(".project-description").textContent = project.description || "A project published with GitHub Pages.";
  link.textContent = project.name;
  link.href = projectPath(project.name);
  link.setAttribute("aria-label", `打开 ${project.name} 项目`);
  time.dateTime = Number.isNaN(updatedAt.getTime()) ? "" : updatedAt.toISOString().slice(0, 10);
  time.textContent = Number.isNaN(updatedAt.getTime()) ? "持续更新" : dateFormatter.format(updatedAt);
  card.style.setProperty("--card-index", index);

  return fragment;
}

function renderProjects(projects) {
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
  syncStatus.lastChild.textContent = ` ${message}`;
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
    const projects = repositories
      .filter((repository) => repository.has_pages && repository.name !== ROOT_REPOSITORY)
      .sort((left, right) => new Date(right.updated_at) - new Date(left.updated_at));

    renderProjects(projects);
    setStatus("ready", `${projects.length} 个项目 · 已从 GitHub 同步`);
  } catch (error) {
    renderProjects(fallbackProjects);
    setStatus("fallback", `${fallbackProjects.length} 个项目 · 当前显示已知目录`);
    console.warn("Project discovery fell back to the embedded directory.", error);
  } finally {
    window.clearTimeout(timeoutId);
  }
}

currentYear.textContent = new Date().getFullYear();
discoverProjects();
