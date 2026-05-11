const app = document.getElementById("app");

const state = {
  user: null,
  activeTab: "dashboard",
  loading: true,
  summary: null,
  knowledge: [],
  components: [],
  maintenanceSteps: [],
  faults: [],
  trainings: [],
  exams: [],
  results: [],
  users: [],
  examDetail: null,
  currentExamId: null,
  selectedComponentId: null,
  searchKeyword: "",
  faultSelections: {},
};

window.addEventListener("error", (event) => {
  showToast(`页面运行异常：${event.message}`, "error");
  renderFatal(event.message);
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason?.message || "请求发生异常";
  showToast(reason, "error");
  renderFatal(reason);
});

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatDate(value) {
  if (!value) return "暂无";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("zh-CN", { hour12: false });
}

function getRoleLabel(role) {
  const map = {
    ADMIN: "管理员",
    TEACHER: "教师",
    STUDENT: "学员",
  };
  return map[role] || role || "未知";
}

function showToast(message, type = "info") {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  wrap.appendChild(toast);
  setTimeout(() => toast.remove(), 2800);
}

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    throw new Error(payload?.message || payload || "请求失败");
  }

  return payload;
}

function skeletonCards(count = 4) {
  return Array.from({ length: count })
    .map(
      () => `
      <div class="item-card">
        <div class="skeleton" style="height: 18px; width: 60%; border-radius: 8px;"></div>
        <div class="skeleton" style="height: 14px; width: 92%; margin-top: 14px; border-radius: 8px;"></div>
        <div class="skeleton" style="height: 14px; width: 78%; margin-top: 10px; border-radius: 8px;"></div>
      </div>`
    )
    .join("");
}

function renderLogin() {
  app.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="brand" style="margin:0 0 18px;">
          <h1>机车制动检修与运用实训软件</h1>
          <p>面向检修、运用与教学场景的一体化实训平台，所有内容均来自数据库，登录后即可使用。</p>
        </div>
        <form id="loginForm" class="form-grid">
          <div class="field">
            <label>用户名</label>
            <input name="username" autocomplete="username" placeholder="请输入用户名" />
          </div>
          <div class="field">
            <label>密码</label>
            <input name="password" type="password" autocomplete="current-password" placeholder="请输入密码" />
          </div>
          <div class="login-actions">
            <button class="primary-btn" type="submit">进入系统</button>
          </div>
        </form>
      
      </div>
    </div>
  `;

  const form = document.getElementById("loginForm");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const username = formData.get("username")?.toString().trim();
    const password = formData.get("password")?.toString().trim();
    if (!username || !password) {
      showToast("请输入用户名和密码", "error");
      return;
    }
    const button = form.querySelector("button[type='submit']");
    const oldText = button.textContent;
    button.disabled = true;
    button.textContent = "登录中...";
    try {
      await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      showToast("登录成功", "success");
      await bootstrap();
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      button.disabled = false;
      button.textContent = oldText;
    }
  });
}

function renderShell() {
  const tabs = [
    ["dashboard", "总览"],
    ["knowledge", "知识库"],
    ["components", "结构图"],
    ["maintenance", "检修流程"],
    ["faults", "故障诊断"],
    ["trainings", "运用实训"],
    ["exams", "考核系统"],
    ["results", "成绩记录"],
  ];

  if (state.user?.role === "ADMIN") {
    tabs.push(["users", "用户管理"]);
  }

  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          <h1>机车制动检修与运用实训软件</h1>
          <p>知识学习、结构查看、流程演练、故障诊断、实训记录、考核评分，一屏贯通。</p>
          <div class="user-chip">
            <div>
              <strong>${escapeHtml(state.user.fullName)}</strong>
              <span>${escapeHtml(getRoleLabel(state.user.role))}</span>
            </div>
            <span class="tag success">在线</span>
          </div>
        </div>
        <nav class="nav">
          ${tabs
            .map(
              ([key, label]) => `
                <button data-tab="${key}" class="${state.activeTab === key ? "active" : ""}">
                  <span>${label}</span>
                  <small>${key === state.activeTab ? "当前" : ""}</small>
                </button>`
            )
            .join("")}
        </nav>
        <div class="sidebar-footer">
          <button class="soft-btn" id="refreshBtn">刷新数据</button>
          <button class="ghost-btn" id="logoutBtn">退出登录</button>
        </div>
      </aside>

      <main class="main">
        <div class="topbar">
          <div>
            <h2>${getTabTitle(state.activeTab)}</h2>
            <p>${getTabDescription(state.activeTab)}</p>
          </div>
          <div class="toolbar">
            <input class="search" id="keywordSearch" placeholder="搜索知识、故障、实训记录..." value="${escapeHtml(state.searchKeyword)}" />
            <button class="primary-btn" id="quickAddBtn">快速新增实训</button>
          </div>
        </div>
        <div id="content"></div>
      </main>
    </div>
  `;

  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.addEventListener("click", async () => {
      state.activeTab = button.dataset.tab;
      renderShell();
      await renderActiveSection();
    });
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await api("/auth/logout", { method: "POST" });
    state.user = null;
    showToast("已退出登录", "success");
    renderLogin();
  });

  document.getElementById("refreshBtn").addEventListener("click", async () => {
    showToast("正在刷新数据", "info");
    await loadAllData();
    renderShell();
    await renderActiveSection();
  });

  document.getElementById("quickAddBtn").addEventListener("click", () => openTrainingDialog());

  const keywordSearch = document.getElementById("keywordSearch");
  keywordSearch.addEventListener("input", (event) => {
    state.searchKeyword = event.target.value.trim();
    if (state.activeTab === "knowledge") {
      renderSectionKnowledge();
    }
    if (state.activeTab === "faults") {
      renderSectionFaults();
    }
    if (state.activeTab === "trainings") {
      renderSectionTrainings();
    }
    if (state.activeTab === "results") {
      renderSectionResults();
    }
  });
}

function getTabTitle(tab) {
  const map = {
    dashboard: "运行总览",
    knowledge: "制动系统知识库",
    components: "制动系统结构图",
    maintenance: "检修流程",
    faults: "故障诊断模拟",
    trainings: "制动操作实训",
    exams: "实训考核",
    results: "成绩与记录",
    users: "用户管理",
  };
  return map[tab] || "运行总览";
}

function getTabDescription(tab) {
  const map = {
    dashboard: "查看系统整体状态、数据概览和最新训练信息。",
    knowledge: "按主题检索制动系统知识，快速定位学习重点。",
    components: "通过交互式结构图查看关键部件与说明。",
    maintenance: "按步骤阅读检修流程，辅助标准化作业。",
    faults: "在真实案例中选择诊断选项，系统即时反馈结果。",
    trainings: "记录训练过程、状态、评分与备注，形成可追溯档案。",
    exams: "完成题库作答并自动评分，结果会同步保存。",
    results: "按账号查看考核结果与提交记录。",
    users: "仅管理员可见，用于维护系统账号。",
  };
  return map[tab] || "";
}

async function bootstrap() {
  const me = await api("/auth/me");
  state.user = me;
  await loadAllData();
  state.loading = false;
  renderShell();
  await renderActiveSection();
}

async function loadAllData() {
  const [summary, knowledge, components, maintenanceSteps, faults, trainings, exams, results] = await Promise.all([
    api("/dashboard"),
    api("/knowledge"),
    api("/components"),
    api("/maintenance-steps"),
    api("/faults"),
    api("/trainings"),
    api("/exams"),
    api("/results"),
  ]);

  state.summary = summary;
  state.knowledge = knowledge;
  state.components = components;
  state.maintenanceSteps = maintenanceSteps;
  state.faults = faults;
  state.trainings = trainings;
  state.exams = exams;
  state.results = results;

  if (state.user?.role === "ADMIN") {
    state.users = await api("/admin/users");
  }
}

async function renderActiveSection() {
  const content = document.getElementById("content");
  content.innerHTML = `
    <div class="panel">
      <div class="skeleton" style="height: 22px; width: 180px; border-radius: 8px;"></div>
      <div style="display:grid;gap:14px;margin-top:16px;">${skeletonCards(3)}</div>
    </div>
  `;

  if (state.activeTab === "dashboard") renderSectionDashboard();
  if (state.activeTab === "knowledge") renderSectionKnowledge();
  if (state.activeTab === "components") renderSectionComponents();
  if (state.activeTab === "maintenance") renderSectionMaintenance();
  if (state.activeTab === "faults") renderSectionFaults();
  if (state.activeTab === "trainings") renderSectionTrainings();
  if (state.activeTab === "exams") renderSectionExams();
  if (state.activeTab === "results") renderSectionResults();
  if (state.activeTab === "users") renderSectionUsers();
}

function renderSectionDashboard() {
  const content = document.getElementById("content");
  const summary = state.summary || {};
  content.innerHTML = `
    <div class="stats-grid">
      ${summaryCard("用户", summary.users ?? 0, "系统登录账号总数")}
      ${summaryCard("知识条目", summary.knowledge ?? 0, "制动系统学习内容")}
      ${summaryCard("部件", summary.components ?? 0, "结构图关键节点")}
      ${summaryCard("考核结果", summary.results ?? 0, "已保存的成绩记录")}
    </div>

    <div class="content-grid" style="margin-top:18px;">
      <section class="panel">
        <div class="panel-header">
          <h3>系统概览</h3>
          <span class="tag">实时数据</span>
        </div>
        <div class="hero-card">
          <h4>制动系统实训平台已就绪</h4>
          <p>所有核心模块都已连接数据库。你可以直接进入知识库学习、查看结构图、执行故障诊断、录入实训记录并完成考核评分。</p>
        </div>
        <div class="cards-grid" style="margin-top:18px;">
          ${summaryMini("检修流程", summary.maintenanceSteps ?? 0)}
          ${summaryMini("故障案例", summary.faults ?? 0)}
          ${summaryMini("实训记录", summary.trainings ?? 0)}
        </div>
      </section>

      <aside class="panel">
        <div class="panel-header">
          <h3>最近状态</h3>
          <span class="tag success">已连接</span>
        </div>
        <div class="item-grid">
          <div class="item-card">
            <div class="item-head">
              <div>
                <h4>当前登录</h4>
                <div class="item-meta">${escapeHtml(state.user.fullName)} · ${escapeHtml(getRoleLabel(state.user.role))}</div>
              </div>
              <span class="tag success">正常</span>
            </div>
          </div>
          <div class="item-card">
            <div class="item-head">
              <div>
                <h4>考核数量</h4>
                <div class="item-meta">当前可用考核：${state.exams.length} 套</div>
              </div>
              <span class="tag warning">待练习</span>
            </div>
          </div>
          <div class="item-card">
            <div class="item-head">
              <div>
                <h4>最近成绩</h4>
                <div class="item-meta">${state.results[0] ? `${escapeHtml(state.results[0].examTitle)} · ${state.results[0].score} 分` : "暂无成绩记录"}</div>
              </div>
              <span class="tag">同步保存</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  `;
}

function summaryCard(title, value, subtitle) {
  return `
    <div class="stat-card">
      <strong>${value}</strong>
      <span>${title}</span>
      <small style="color:var(--muted)">${subtitle}</small>
    </div>
  `;
}

function summaryMini(title, value) {
  return `
    <div class="item-card">
      <div class="item-head">
        <div>
          <h4>${title}</h4>
          <div class="item-meta">${value} 条</div>
        </div>
        <span class="tag">数据</span>
      </div>
    </div>
  `;
}

function renderSectionKnowledge() {
  const keyword = state.searchKeyword;
  const list = state.knowledge.filter((item) =>
    !keyword ||
    [item.category, item.title, item.summary, item.content, item.tags].some((value) => String(value || "").includes(keyword))
  );
  const content = document.getElementById("content");
  content.innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <h3>知识条目</h3>
        <span class="tag">${list.length} 条结果</span>
      </div>
      <div class="cards-grid">
        ${list
          .map(
            (item) => `
              <article class="item-card">
                <div class="item-head">
                  <div>
                    <span class="tag">${escapeHtml(item.category)}</span>
                    <h4 style="margin-top:12px;">${escapeHtml(item.title)}</h4>
                  </div>
                  <span class="tag success">已入库</span>
                </div>
                <p class="item-meta" style="margin-top:10px;">${escapeHtml(item.summary)}</p>
                <p style="color:var(--text);line-height:1.8;margin:12px 0 0;">${escapeHtml(item.content)}</p>
              </article>`
          )
          .join("") || `<div class="item-card">暂无匹配内容</div>`}
      </div>
    </section>
  `;
}

function renderSectionComponents() {
  const selected = state.components.find((item) => item.id === state.selectedComponentId) || state.components[0];
  if (!state.selectedComponentId && selected) state.selectedComponentId = selected.id;

  const content = document.getElementById("content");
  content.innerHTML = `
    <div class="content-grid">
      <section class="panel">
        <div class="panel-header">
          <h3>结构图</h3>
          <span class="tag">点击部件查看说明</span>
        </div>
        <div class="diagram-wrap">
          ${renderDiagram()}
        </div>
      </section>
      <aside class="panel">
        <div class="panel-header">
          <h3>部件详情</h3>
          <span class="tag success">交互</span>
        </div>
        ${selected ? renderComponentDetail(selected) : `<div class="item-card">暂无部件数据</div>`}
      </aside>
    </div>
  `;

  document.querySelectorAll("[data-component-id]").forEach((node) => {
    node.addEventListener("click", () => {
      state.selectedComponentId = Number(node.dataset.componentId);
      renderSectionComponents();
    });
  });
}

function renderDiagram() {
  if (!state.components.length) {
    return `<div class="item-card">暂无结构图数据</div>`;
  }

  const nodes = state.components
    .map(
      (component) => `
        <g class="node ${state.selectedComponentId === component.id ? "active" : ""}" data-component-id="${component.id}" transform="translate(${component.positionX}, ${component.positionY})">
          <rect rx="18" ry="18" width="140" height="58"></rect>
          <text x="18" y="26">${escapeHtml(component.code)}</text>
          <text x="18" y="44" font-size="12" fill="#9bb3df">${escapeHtml(component.name)}</text>
        </g>`
    )
    .join("");

  const lines = state.components
    .slice(1)
    .map((component, index) => {
      const prev = state.components[index];
      const x1 = prev.positionX + 140;
      const y1 = prev.positionY + 29;
      const x2 = component.positionX;
      const y2 = component.positionY + 29;
      return `<line class="diagram-line" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"></line>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 980 420" preserveAspectRatio="none">
      ${lines}
      ${nodes}
    </svg>
  `;
}

function renderComponentDetail(component) {
  return `
    <div class="detail-card">
      <span class="tag">${escapeHtml(component.status)}</span>
      <h4 style="margin:12px 0 8px;">${escapeHtml(component.name)}</h4>
      <div class="item-meta">编号：${escapeHtml(component.code)}</div>
      <p style="color:var(--text);line-height:1.8;margin:12px 0 0;">${escapeHtml(component.description)}</p>
      <div class="item-actions">
        <span class="tag">坐标 ${component.positionX}, ${component.positionY}</span>
        <span class="tag success">${escapeHtml(component.tags)}</span>
      </div>
    </div>
  `;
}

function renderSectionMaintenance() {
  const content = document.getElementById("content");
  const grouped = groupBy(state.maintenanceSteps, "phase");
  content.innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <h3>检修流程</h3>
        <span class="tag">标准步骤</span>
      </div>
      <div class="flow">
        ${Object.entries(grouped)
          .map(
            ([phase, steps]) => `
              <div class="item-card">
                <div class="item-head">
                  <div>
                    <h4>${escapeHtml(phase)}</h4>
                    <div class="item-meta">${steps.length} 个步骤</div>
                  </div>
                  <span class="tag warning">流程</span>
                </div>
                <div class="flow" style="margin-top:14px;">
                  ${steps
                    .map(
                      (step) => `
                        <div class="flow-step">
                          <div class="flow-no">${step.stepNo}</div>
                          <div>
                            <strong>${escapeHtml(step.title)}</strong>
                            <small>风险等级：${escapeHtml(step.riskLevel)}</small>
                            <p>${escapeHtml(step.description)}</p>
                            <div class="item-actions"><span class="tag success">${escapeHtml(step.expectedResult)}</span></div>
                          </div>
                        </div>`
                    )
                    .join("")}
                </div>
              </div>`
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderSectionFaults() {
  const keyword = state.searchKeyword;
  const list = state.faults.filter((item) =>
    !keyword ||
    [item.title, item.symptom, item.cause, item.analysis, item.difficulty].some((value) => String(value || "").includes(keyword))
  );
  const content = document.getElementById("content");
  content.innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <h3>故障诊断模拟</h3>
        <span class="tag danger">结果即时反馈</span>
      </div>
      <div class="item-grid">
        ${list
          .map(
            (fault) => `
              <article class="item-card">
                <div class="item-head">
                  <div>
                    <span class="tag">${escapeHtml(fault.difficulty)}</span>
                    <h4 style="margin-top:12px;">${escapeHtml(fault.title)}</h4>
                  </div>
                  <span class="tag warning">案例</span>
                </div>
                <p class="item-meta" style="margin-top:10px;">现象：${escapeHtml(fault.symptom)}</p>
                <p style="color:var(--text);line-height:1.8;">原因：${escapeHtml(fault.cause)}</p>
                <div class="option-list" style="margin-top:14px;">
                  ${Object.entries(fault.options || {})
                    .map(
                      ([key, value]) => `
                        <label class="radio-item">
                          <input type="radio" name="fault-${fault.id}" value="${escapeHtml(key)}" ${state.faultSelections[fault.id] === key ? "checked" : ""} />
                          <div><strong>${escapeHtml(key)}.</strong> ${escapeHtml(value)}</div>
                        </label>`
                    )
                    .join("")}
                </div>
                <div class="item-actions">
                  <button class="primary-btn" data-diagnose="${fault.id}">提交诊断</button>
                </div>
                <div class="item-meta" id="fault-result-${fault.id}" style="margin-top:10px;"></div>
              </article>`
          )
          .join("")}
      </div>
    </section>
  `;

  document.querySelectorAll("input[type='radio']").forEach((input) => {
    input.addEventListener("change", () => {
      const id = Number(input.name.split("-")[1]);
      state.faultSelections[id] = input.value;
    });
  });

  document.querySelectorAll("[data-diagnose]").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = Number(button.dataset.diagnose);
      const selected = state.faultSelections[id];
      if (!selected) {
        showToast("请先选择一个诊断选项", "error");
        return;
      }
      button.disabled = true;
      try {
        const result = await api(`/faults/${id}/diagnose`, {
          method: "POST",
          body: JSON.stringify({ selectedOption: selected }),
        });
        const target = document.getElementById(`fault-result-${id}`);
        target.innerHTML = `
          <span class="tag ${result.correct ? "success" : "danger"}">${result.correct ? "诊断正确" : "诊断未命中"}</span>
          <div style="margin-top:10px;color:var(--text);line-height:1.8;">${escapeHtml(result.analysis)}</div>
        `;
        showToast(result.correct ? "诊断成功" : "诊断结果已反馈", result.correct ? "success" : "info");
      } catch (error) {
        showToast(error.message, "error");
      } finally {
        button.disabled = false;
      }
    });
  });
}

function renderSectionTrainings() {
  const keyword = state.searchKeyword;
  const list = state.trainings.filter((item) =>
    !keyword ||
    [item.title, item.scenario, item.status, item.note].some((value) => String(value || "").includes(keyword))
  );
  const content = document.getElementById("content");
  content.innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <h3>制动操作实训</h3>
        <button class="primary-btn" id="createTrainingBtn">新增实训记录</button>
      </div>
      <div class="item-grid">
        ${list
          .map(
            (training) => `
              <article class="item-card">
                <div class="item-head">
                  <div>
                    <span class="tag">${escapeHtml(training.status)}</span>
                    <h4 style="margin-top:12px;">${escapeHtml(training.title)}</h4>
                  </div>
                  <span class="tag success">${training.score} 分</span>
                </div>
                <p class="item-meta" style="margin-top:10px;">场景：${escapeHtml(training.scenario)}</p>
                <p style="color:var(--text);line-height:1.8;">记录：${escapeHtml(training.note)}</p>
                <div class="item-actions">
                  <button class="soft-btn" data-training-edit="${training.id}">编辑</button>
                  <button class="danger-btn" data-training-delete="${training.id}">删除</button>
                </div>
              </article>`
          )
          .join("") || `<div class="item-card">暂无实训记录</div>`}
      </div>
    </section>
  `;

  document.getElementById("createTrainingBtn").addEventListener("click", () => openTrainingDialog());

  document.querySelectorAll("[data-training-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = state.trainings.find((training) => training.id === Number(button.dataset.trainingEdit));
      openTrainingDialog(item);
    });
  });

  document.querySelectorAll("[data-training-delete]").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = Number(button.dataset.trainingDelete);
      const confirmed = await confirmDialog({
        title: "删除实训记录",
        message: "删除后将无法恢复，请确认是否继续？",
        confirmText: "确认删除",
        danger: true,
      });
      if (!confirmed) return;
      try {
        await api(`/trainings/${id}`, { method: "DELETE" });
        showToast("删除成功", "success");
        await loadAllData();
        renderSectionTrainings();
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  });
}

function renderSectionExams() {
  const content = document.getElementById("content");
  content.innerHTML = `
    <div class="content-grid">
      <section class="panel">
        <div class="panel-header">
          <h3>考核列表</h3>
          <span class="tag">自动评分</span>
        </div>
        <div class="item-grid">
          ${state.exams
            .map(
              (exam) => `
                <article class="item-card">
                  <div class="item-head">
                    <div>
                      <span class="tag">${exam.active ? "启用" : "停用"}</span>
                      <h4 style="margin-top:12px;">${escapeHtml(exam.title)}</h4>
                    </div>
                    <span class="tag success">${exam.totalScore} 分</span>
                  </div>
                  <p class="item-meta" style="margin-top:10px;">${escapeHtml(exam.description)}</p>
                  <div class="item-actions">
                    <button class="primary-btn" data-exam-open="${exam.id}">开始考核</button>
                  </div>
                </article>`
            )
            .join("")}
        </div>
      </section>
      <aside class="panel">
        <div class="panel-header">
          <h3>作答面板</h3>
          <span class="tag warning">提交后保存到数据库</span>
        </div>
        <div id="examWorkspace" class="item-card">请选择一套考核开始作答。</div>
      </aside>
    </div>
  `;

  document.querySelectorAll("[data-exam-open]").forEach((button) => {
    button.addEventListener("click", () => openExam(Number(button.dataset.examOpen)));
  });
}

async function openExam(id) {
  try {
    const exam = await api(`/exams/${id}`);
    state.examDetail = exam;
    state.currentExamId = id;
    renderExamWorkspace();
    showToast("考核已打开", "success");
  } catch (error) {
    showToast(error.message, "error");
  }
}

function renderExamWorkspace() {
  const workspace = document.getElementById("examWorkspace");
  if (!workspace || !state.examDetail) return;
  const answers = state.examDetail.questions
    .map(
      (question, index) => `
        <div class="item-card">
          <strong>${index + 1}. ${escapeHtml(question.stem)}</strong>
          <div class="radio-list" style="margin-top:12px;">
            ${Object.entries(question.options)
              .map(
                ([key, value]) => `
                  <label class="radio-item">
                    <input type="radio" name="exam-${question.id}" value="${escapeHtml(key)}" />
                    <div><strong>${escapeHtml(key)}.</strong> ${escapeHtml(value)}</div>
                  </label>`
              )
              .join("")}
          </div>
        </div>`
    )
    .join("");

  workspace.innerHTML = `
    <div class="item-head">
      <div>
        <h4>${escapeHtml(state.examDetail.title)}</h4>
        <div class="item-meta">时长 ${state.examDetail.durationMinutes} 分钟 · 总分 ${state.examDetail.totalScore} 分</div>
      </div>
      <span class="tag success">在线作答</span>
    </div>
    <div class="item-grid" style="margin-top:14px;">${answers}</div>
    <div class="item-actions" style="margin-top:14px;">
      <button class="primary-btn" id="submitExamBtn">提交考核</button>
    </div>
    <div id="examResult" class="item-meta" style="margin-top:10px;"></div>
  `;

  document.getElementById("submitExamBtn").addEventListener("click", async () => {
    const answersMap = {};
    state.examDetail.questions.forEach((question) => {
      const selected = document.querySelector(`input[name="exam-${question.id}"]:checked`);
      if (selected) {
        answersMap[question.id] = selected.value;
      }
    });
    try {
      const result = await api(`/exams/${state.currentExamId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers: answersMap }),
      });
      const target = document.getElementById("examResult");
      target.innerHTML = `
        <span class="tag success">得分 ${result.score} / ${result.totalScore}</span>
        <div style="margin-top:10px;">结果已保存到成绩记录。</div>
      `;
      showToast("提交成功", "success");
      await loadAllData();
      if (state.activeTab === "results") renderSectionResults();
    } catch (error) {
      showToast(error.message, "error");
    }
  });
}

function renderSectionResults() {
  const keyword = state.searchKeyword;
  const list = state.results.filter((item) =>
    !keyword || [item.examTitle, String(item.score), String(item.userId)].some((value) => String(value || "").includes(keyword))
  );
  const content = document.getElementById("content");
  content.innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <h3>成绩与记录</h3>
        <span class="tag">${list.length} 条记录</span>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>考核名称</th>
            <th>得分</th>
            <th>用户编号</th>
            <th>提交时间</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map(
              (item) => `
                <tr>
                  <td>${escapeHtml(item.examTitle)}</td>
                  <td>${item.score}</td>
                  <td>${item.userId}</td>
                  <td>${formatDate(item.submittedAt)}</td>
                </tr>`
            )
            .join("") || `<tr><td colspan="4">暂无成绩记录</td></tr>`}
        </tbody>
      </table>
    </section>
  `;
}

function renderSectionUsers() {
  const content = document.getElementById("content");
  content.innerHTML = `
    <div class="content-grid">
      <section class="panel">
        <div class="panel-header">
          <h3>用户管理</h3>
          <button class="primary-btn" id="createUserBtn">新增用户</button>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>账号</th>
              <th>姓名</th>
              <th>角色</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${state.users
              .map(
                (user) => `
                  <tr>
                    <td>${escapeHtml(user.username)}</td>
                    <td>${escapeHtml(user.fullName)}</td>
                    <td>${escapeHtml(getRoleLabel(user.role))}</td>
                    <td>${user.enabled ? "启用" : "停用"}</td>
                    <td>
                      <button class="soft-btn" data-user-edit="${user.id}">编辑</button>
                      <button class="danger-btn" data-user-delete="${user.id}" ${user.username === "admin" ? "disabled" : ""}>删除</button>
                    </td>
                  </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </section>
      <aside class="panel">
        <div class="panel-header">
          <h3>说明</h3>
          <span class="tag warning">管理员权限</span>
        </div>
        <div class="item-card">
          用户管理用于维护实训系统账号。系统管理员可以新增、编辑和删除用户，普通用户无法进入该模块。
        </div>
      </aside>
    </div>
  `;

  document.getElementById("createUserBtn").addEventListener("click", () => openUserDialog());

  document.querySelectorAll("[data-user-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      const user = state.users.find((item) => item.id === Number(button.dataset.userEdit));
      openUserDialog(user);
    });
  });

  document.querySelectorAll("[data-user-delete]").forEach((button) => {
    button.addEventListener("click", async () => {
      const confirmed = await confirmDialog({
        title: "删除用户",
        message: "删除后该账号将无法登录，请确认是否继续？",
        confirmText: "确认删除",
        danger: true,
      });
      if (!confirmed) return;
      try {
        await api(`/admin/users/${button.dataset.userDelete}`, { method: "DELETE" });
        showToast("删除成功", "success");
        await loadAllData();
        renderSectionUsers();
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  });
}

function groupBy(list, key) {
  return list.reduce((acc, item) => {
    const groupKey = item[key] || "未分类";
    if (!acc[groupKey]) acc[groupKey] = [];
    acc[groupKey].push(item);
    return acc;
  }, {});
}

function showDialog(innerHTML, options = {}) {
  const mask = document.createElement("div");
  mask.className = "dialog-mask";
  mask.innerHTML = `
    <div class="dialog">
      ${innerHTML}
    </div>
  `;
  document.body.appendChild(mask);
  const close = () => mask.remove();
  if (!options.disableBackdropClose) {
    mask.addEventListener("click", (event) => {
      if (event.target === mask) close();
    });
  }
  return { mask, close };
}

function confirmDialog({ title, message, confirmText = "确认", danger = false }) {
  return new Promise((resolve) => {
    const { close } = showDialog(`
      <div class="dialog-header">
        <h3>${escapeHtml(title)}</h3>
        <button class="ghost-btn" data-close>关闭</button>
      </div>
      <div class="dialog-body">
        <div class="item-card">${escapeHtml(message)}</div>
      </div>
      <div class="dialog-footer">
        <button class="ghost-btn" data-cancel>取消</button>
        <button class="${danger ? "danger-btn" : "primary-btn"}" data-confirm>${escapeHtml(confirmText)}</button>
      </div>
    `);
    const mask = document.body.lastElementChild;
    mask.querySelector("[data-close]").addEventListener("click", () => {
      close();
      resolve(false);
    });
    mask.querySelector("[data-cancel]").addEventListener("click", () => {
      close();
      resolve(false);
    });
    mask.querySelector("[data-confirm]").addEventListener("click", () => {
      close();
      resolve(true);
    });
  });
}

function openTrainingDialog(training = null) {
  const isEdit = Boolean(training);
  const { close } = showDialog(`
    <div class="dialog-header">
      <h3>${isEdit ? "编辑实训记录" : "新增实训记录"}</h3>
      <button class="ghost-btn" data-close>关闭</button>
    </div>
    <form id="trainingForm" class="dialog-body form-grid">
      <div class="field">
        <label>标题</label>
        <input name="title" value="${escapeHtml(training?.title || "")}" placeholder="请输入实训标题" />
      </div>
      <div class="field">
        <label>场景</label>
        <input name="scenario" value="${escapeHtml(training?.scenario || "")}" placeholder="请输入场景描述" />
      </div>
      <div class="field">
        <label>状态</label>
        <select name="status">
          ${["进行中", "已完成", "待复核"]
            .map((value) => `<option value="${value}" ${training?.status === value ? "selected" : ""}>${value}</option>`)
            .join("")}
        </select>
      </div>
      <div class="field">
        <label>分数</label>
        <input name="score" type="number" min="0" max="100" value="${escapeHtml(training?.score ?? 0)}" />
      </div>
      <div class="field">
        <label>记录</label>
        <textarea name="note" placeholder="请输入实训过程和结论">${escapeHtml(training?.note || "")}</textarea>
      </div>
    </form>
    <div class="dialog-footer">
      <button class="ghost-btn" data-cancel>取消</button>
      <button class="primary-btn" data-submit>${isEdit ? "保存修改" : "创建记录"}</button>
    </div>
  `);
  const mask = document.body.lastElementChild;
  mask.querySelector("[data-close]").addEventListener("click", close);
  mask.querySelector("[data-cancel]").addEventListener("click", close);
  mask.querySelector("[data-submit]").addEventListener("click", async () => {
    const form = mask.querySelector("#trainingForm");
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.score = Number(payload.score || 0);
    try {
      await api(isEdit ? `/trainings/${training.id}` : "/trainings", {
        method: isEdit ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      showToast(isEdit ? "修改成功" : "创建成功", "success");
      close();
      await loadAllData();
      renderSectionTrainings();
    } catch (error) {
      showToast(error.message, "error");
    }
  });
}

function openUserDialog(user = null) {
  const isEdit = Boolean(user);
  const { close } = showDialog(`
    <div class="dialog-header">
      <h3>${isEdit ? "编辑用户" : "新增用户"}</h3>
      <button class="ghost-btn" data-close>关闭</button>
    </div>
    <form id="userForm" class="dialog-body form-grid">
      <div class="field">
        <label>账号</label>
        <input name="username" ${isEdit ? "disabled" : ""} value="${escapeHtml(user?.username || "")}" placeholder="请输入账号" />
      </div>
      <div class="field">
        <label>密码${isEdit ? "（可不填写，表示不修改）" : ""}</label>
        <input name="password" type="password" placeholder="请输入密码" />
      </div>
      <div class="field">
        <label>姓名</label>
        <input name="fullName" value="${escapeHtml(user?.fullName || "")}" placeholder="请输入姓名" />
      </div>
      <div class="field">
        <label>角色</label>
        <select name="role">
          ${["ADMIN", "TEACHER", "STUDENT"]
            .map((value) => `<option value="${value}" ${user?.role === value ? "selected" : ""}>${getRoleLabel(value)}</option>`)
            .join("")}
        </select>
      </div>
      <div class="field">
        <label>状态</label>
        <select name="enabled">
          <option value="true" ${user?.enabled !== false ? "selected" : ""}>启用</option>
          <option value="false" ${user?.enabled === false ? "selected" : ""}>停用</option>
        </select>
      </div>
    </form>
    <div class="dialog-footer">
      <button class="ghost-btn" data-cancel>取消</button>
      <button class="primary-btn" data-submit>${isEdit ? "保存修改" : "创建用户"}</button>
    </div>
  `);
  const mask = document.body.lastElementChild;
  mask.querySelector("[data-close]").addEventListener("click", close);
  mask.querySelector("[data-cancel]").addEventListener("click", close);
  mask.querySelector("[data-submit]").addEventListener("click", async () => {
    const form = mask.querySelector("#userForm");
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.enabled = payload.enabled === "true";
    if (!payload.password) delete payload.password;
    try {
      await api(isEdit ? `/admin/users/${user.id}` : "/admin/users", {
        method: isEdit ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      showToast(isEdit ? "修改成功" : "创建成功", "success");
      close();
      await loadAllData();
      renderSectionUsers();
    } catch (error) {
      showToast(error.message, "error");
    }
  });
}

function renderFatal(message) {
  app.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <h1>页面暂时无法展示</h1>
        <p>${escapeHtml(message)}</p>
        <button class="primary-btn" id="reloadBtn">重新加载</button>
      </div>
    </div>
  `;
  document.getElementById("reloadBtn").addEventListener("click", () => window.location.reload());
}

async function init() {
  try {
    renderLogin();
    await bootstrap();
  } catch (error) {
    const message = error.message || "请先登录";
    if (message.includes("请先登录") || message.includes("登录状态已失效")) {
      renderLogin();
      return;
    }
    renderFatal(message);
  }
}

init();
