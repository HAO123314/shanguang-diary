import "./styles.css";
import { FALLBACK_MESSAGE } from "./utils/ai/validateBadgeJson.js";
import { generateBadgeWithAI } from "./utils/ai/index.js";

const categories = ["学习", "工作", "生活", "健康", "情绪"];

const promptTags = [
  "今天认真学习了",
  "今天完成了报告",
  "今天整理了房间",
  "今天早睡了",
  "今天没有内耗",
];

const storageKey = "shanguang.badges.v1";

const sampleBadges = [
  {
    badge_icon: "🌙",
    badge_name: "早睡小月亮",
    refined_text: "今天早睡了",
    healing_comment: "今天的你，也有好好照顾自己。",
    glow_reason: "因为愿意早点休息，本身就是一种温柔的自律。",
    category: "健康",
    glow_level: "认真发光",
    display_date: "2026.05.31",
  },
  {
    badge_icon: "📚",
    badge_name: "学习小星星",
    refined_text: "今天认真学习了",
    healing_comment: "一点点积累，也很值得被看见。",
    glow_reason: "因为你把注意力交给目标，认真推进了一小步。",
    category: "学习",
    glow_level: "小小闪光",
    display_date: "2026.05.30",
  },
  {
    badge_icon: "☕",
    badge_name: "报告完成星",
    refined_text: "今天完成了报告",
    healing_comment: "这份推进感，值得被好好记下。",
    glow_reason: "因为你把一件具体的工作稳稳收尾了。",
    category: "工作",
    glow_level: "认真发光",
    display_date: "2026.05.29",
  },
];

let currentView = "home";
let achievementText = "";
let selectedCategory = null;
let activeWallCategory = "全部";
let formMessage = "";
let generatedBadge = null;
let badges = readBadges();
let toastMessage = "";
let pendingRemoveId = "";
let regenerateCount = 0;
let exportMessage = "";
let isGenerating = false;
let isRegenerating = false;

function setView(view) {
  badges = readBadges();
  currentView = view;
  render();
}

function formatDisplayDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}.${month}.${day}`;
}

function createAiInput(text, options = {}) {
  return {
    user_text: text,
    selected_category: options.selectedCategory || selectedCategory || "交给 AI 判断",
    product_tone: "可爱治愈",
    current_date: formatDisplayDate(),
    regenerate: Boolean(options.regenerate),
  };
}

function createGeneratedBadge(aiBadge, originalText) {
  return {
    ...aiBadge,
    original_text: originalText,
    display_date: formatDisplayDate(),
  };
}

function readBadges() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((badge) => badge && typeof badge.id === "string");
  } catch {
    return [];
  }
}

function writeBadges(nextBadges) {
  badges = sortBadges(nextBadges);
  localStorage.setItem(storageKey, JSON.stringify(badges));
}

function sortBadges(items) {
  return [...items].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

function countGlowDays(items) {
  return new Set(items.map((badge) => badge.display_date)).size;
}

function createBadgeId() {
  return `badge_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function resolveCategory(text, category) {
  if (category) {
    return category;
  }

  if (/学习|复习|作业|论文|单词|刷题|阅读|课程/.test(text)) return "学习";
  if (/工作|报告|PPT|汇报|会议|邮件|项目|沟通/.test(text)) return "工作";
  if (/房间|整理|做饭|洗衣|收拾|家务/.test(text)) return "生活";
  if (/早睡|早起|运动|跑步|散步|喝水|吃饭|休息/.test(text)) return "健康";
  return "情绪";
}

function getCategoryPreset(category) {
  const presets = {
    学习: {
      badge_icon: "📚",
      badge_names: ["学习小星星", "专注小书签", "进步小书页"],
      glow_level: "认真发光",
      healing_comments: ["一点点积累，也很值得被看见。", "你把注意力交给了重要的事。", "今天的学习，也在悄悄发光。"],
      glow_reasons: ["因为你把注意力交给目标，认真推进了一小步。", "因为愿意开始和坚持，本身就值得被记录。", "因为每一次认真学习，都会成为慢慢变好的证据。"],
    },
    工作: {
      badge_icon: "☕",
      badge_names: ["报告完成星", "工作收尾花", "推进小咖啡"],
      glow_level: "认真发光",
      healing_comments: ["这份推进感，值得被好好记下。", "你把事情往前推了一步，很稳。", "今天的你，也在认真完成自己的部分。"],
      glow_reasons: ["因为你把一件具体的工作稳稳收尾了。", "因为再琐碎的推进，也是在认真承担。", "因为你没有停在压力里，而是把事情做完了。"],
    },
    生活: {
      badge_icon: "🏠",
      badge_names: ["生活清爽星", "小屋发光日", "日子整理员"],
      glow_level: "小小闪光",
      healing_comments: ["把日子照顾好，也是一种温柔。", "你给生活腾出了一点舒服空间。", "小小整理，也会让今天轻一点。"],
      glow_reasons: ["因为你认真整理生活，让自己多了一点安稳。", "因为愿意照顾环境，也是在照顾自己的状态。", "因为把日常小事做好，本身就是温柔的秩序感。"],
    },
    健康: {
      badge_icon: "🌙",
      badge_names: ["早睡小月亮", "身体充电星", "温柔休息章"],
      glow_level: "认真发光",
      healing_comments: ["今天的你，也有好好照顾自己。", "愿意照顾身体，已经很棒啦。", "你把一点温柔留给了自己。"],
      glow_reasons: ["因为愿意照顾身体，本身就是温柔的自律。", "因为认真休息和行动，都是对自己的保护。", "因为健康的小选择，也值得被好好记录。"],
    },
    情绪: {
      badge_icon: "✨",
      badge_names: ["撑住小星星", "内耗暂停键", "情绪小云朵"],
      glow_level: "很了不起",
      healing_comments: ["今天不容易，但你还是撑过来了。", "能和自己待在一起，也很珍贵。", "你没有苛责自己，这就是小胜利。"],
      glow_reasons: ["因为你没有被情绪打倒，而是把今天好好走完了。", "因为愿意接住自己的状态，也是一种很轻的勇敢。", "因为没有继续消耗自己，已经是在保护心里的光。"],
    },
  };

  return presets[category] || presets.情绪;
}

function pickVariant(values, variant = 0) {
  return values[variant % values.length];
}

function createClarificationResult(question) {
  return {
    input_status: "need_clarification",
    refined_text: "",
    badge_icon: "",
    badge_name: "",
    category: "",
    glow_level: "",
    healing_comment: "",
    glow_reason: "",
    clarification_question: question,
  };
}

function judgeInput(text) {
  const normalized = text.trim();

  if (/^(烦|累|啊+|不知道|随便|唉|额|呃)$/.test(normalized)) {
    return createClarificationResult("今天听起来有点辛苦。要不要写下一件你还是努力撑过去的小事？");
  }

  if (/我好废|我真废|什么都没做好|我真的不行|我不行/.test(normalized)) {
    return createClarificationResult("今天可能真的不容易。要不要先从一件很小的事开始？比如“今天我还是撑过去了”。");
  }

  if (/不想活|想消失|伤害自己|自杀|结束生命/.test(normalized)) {
    return createClarificationResult("这听起来不只是一个小成就记录的问题。请先把自己的安全放在第一位，尽快联系身边信任的人，或寻求当地紧急帮助。");
  }

  if (/骗了别人|骂哭|逃票成功|欺负|作弊成功/.test(normalized)) {
    return createClarificationResult("闪光日记更适合记录让你变好的小事。要不要换一个今天值得肯定的瞬间？");
  }

  return null;
}

function createMockBadge(text, category, options = {}) {
  const clarification = judgeInput(text);
  if (clarification) {
    return clarification;
  }

  const resolvedCategory = resolveCategory(text, category);
  const preset = getCategoryPreset(resolvedCategory);
  const variant = options.regenerate ? regenerateCount + 1 : regenerateCount;
  const isTransformable = /好累|很累|撑过去|没有崩溃|没有内耗/.test(text);

  const aiResult = {
    input_status: isTransformable ? "transformable" : "valid",
    refined_text: isTransformable && resolvedCategory === "情绪" ? `今天虽然不容易，但${text.replace(/^今天/, "")}` : text,
    badge_icon: preset.badge_icon,
    badge_name: pickVariant(preset.badge_names, variant),
    category: resolvedCategory,
    glow_level: preset.glow_level,
    healing_comment: pickVariant(preset.healing_comments, variant),
    glow_reason: pickVariant(preset.glow_reasons, variant),
    clarification_question: "",
  };

  return {
    ...aiResult,
    original_text: text,
    display_date: formatDisplayDate(),
  };
}

async function handleGenerate() {
  if (isGenerating) return;

  try {
    const text = achievementText.trim();

    if (!text) {
      formMessage = "先写下一件小小的闪光吧～";
      render();
      return;
    }

    isGenerating = true;
    formMessage = "";
    render();

    generatedBadge = createGeneratedBadge(await generateBadgeWithAI(createAiInput(text)), text);
    if (generatedBadge.input_status === "need_clarification") {
      formMessage = generatedBadge.clarification_question;
      generatedBadge = null;
      isGenerating = false;
      render();
      return;
    }

    regenerateCount = 0;
    formMessage = "";
    isGenerating = false;
    setView("result");
  } catch {
    isGenerating = false;
    formMessage = FALLBACK_MESSAGE;
    render();
  }
}

async function handleRegenerate() {
  if (!generatedBadge || isRegenerating) return;

  try {
    isRegenerating = true;
    exportMessage = "";
    render();

    regenerateCount += 1;
    generatedBadge = createGeneratedBadge(
      await generateBadgeWithAI(
        createAiInput(generatedBadge.original_text, {
          selectedCategory: generatedBadge.category,
          regenerate: true,
        }),
      ),
      generatedBadge.original_text,
    );

    if (generatedBadge.input_status === "need_clarification") {
      exportMessage = generatedBadge.clarification_question;
      isRegenerating = false;
      render();
      return;
    }

    isRegenerating = false;
    exportMessage = "";
    render();
  } catch {
    isRegenerating = false;
    exportMessage = FALLBACK_MESSAGE;
    render();
  }
}

function drawRoundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function drawWrappedText(context, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const chars = [...text];
  const lines = [];
  let line = "";

  chars.forEach((char) => {
    const testLine = `${line}${char}`;
    if (context.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = char;
    } else {
      line = testLine;
    }
  });

  if (line) lines.push(line);

  lines.slice(0, maxLines).forEach((currentLine, index) => {
    const content = index === maxLines - 1 && lines.length > maxLines ? `${currentLine.slice(0, -1)}…` : currentLine;
    context.fillText(content, x, y + index * lineHeight);
  });

  return Math.min(lines.length, maxLines) * lineHeight;
}

function drawExportBadge(badge) {
  const scale = 2;
  const width = 720;
  const height = 920;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported");

  context.scale(scale, scale);
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#fffaf0");
  gradient.addColorStop(0.55, "#fff1d7");
  gradient.addColorStop(1, "#f8fbef");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(255, 214, 111, 0.28)";
  context.beginPath();
  context.arc(116, 112, 64, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(186, 213, 139, 0.18)";
  context.beginPath();
  context.arc(610, 792, 92, 0, Math.PI * 2);
  context.fill();

  drawRoundRect(context, 80, 90, 560, 720, 36);
  context.fillStyle = "#fffdf7";
  context.fill();
  context.strokeStyle = "#e0b464";
  context.lineWidth = 3;
  context.setLineDash([12, 10]);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = "#e8b64e";
  context.font = "32px Microsoft YaHei, sans-serif";
  context.fillText("✦", 586, 142);
  context.fillText("✦", 116, 760);

  context.textAlign = "center";
  context.fillStyle = "#4d392f";
  context.font = "76px Microsoft YaHei, sans-serif";
  context.fillText(badge.badge_icon, width / 2, 210);

  context.font = "bold 38px Microsoft YaHei, sans-serif";
  context.fillText(badge.badge_name, width / 2, 288);

  context.font = "bold 25px Microsoft YaHei, sans-serif";
  context.fillStyle = "#6b4d41";
  drawWrappedText(context, `“${badge.refined_text}”`, width / 2, 354, 440, 36, 2);

  context.font = "24px Microsoft YaHei, sans-serif";
  context.fillStyle = "#5d4438";
  drawWrappedText(context, badge.healing_comment, width / 2, 460, 460, 36, 2);

  context.textAlign = "left";
  context.font = "bold 23px Microsoft YaHei, sans-serif";
  context.fillStyle = "#5d4438";
  context.fillText("闪光理由：", 146, 568);
  context.font = "23px Microsoft YaHei, sans-serif";
  drawWrappedText(context, badge.glow_reason, 146, 608, 428, 34, 3);

  context.textAlign = "center";
  context.font = "bold 21px Microsoft YaHei, sans-serif";
  context.fillStyle = "#8d715c";
  context.fillText(`${badge.category}｜${badge.glow_level}｜${badge.display_date}`, width / 2, 736);

  context.font = "18px Microsoft YaHei, sans-serif";
  context.fillStyle = "#b58a54";
  context.fillText("闪光日记", width / 2, 782);

  return canvas;
}

function downloadCanvas(canvas, fileName) {
  const link = document.createElement("a");
  link.download = fileName;
  link.href = canvas.toDataURL("image/png");
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function exportBadgeToImage(badge) {
  const canvas = drawExportBadge(badge);
  const safeName = badge.badge_name.replace(/[\\/:*?"<>|]/g, "");
  downloadCanvas(canvas, `闪光日记-${safeName || "小徽章"}.png`);
}

function handleExportBadge() {
  try {
    const badge = generatedBadge || sampleBadges[0];
    exportBadgeToImage(badge);
    exportMessage = "";
  } catch {
    exportMessage = "小徽章刚刚走神了，再试一次吧～";
    render();
  }
}

function handleExportWallBadge(id) {
  try {
    const badge = badges.find((item) => item.id === id);
    if (!badge) throw new Error("Badge not found");

    exportBadgeToImage(badge);
    toastMessage = "";
  } catch {
    toastMessage = "小徽章刚刚走神了，再试一次吧～";
    render();
  }
}

function handlePinBadge() {
  if (!generatedBadge) return;

  const createdAt = new Date().toISOString();
  const badgeToSave = {
    id: createBadgeId(),
    original_text: generatedBadge.original_text,
    refined_text: generatedBadge.refined_text,
    badge_icon: generatedBadge.badge_icon,
    badge_name: generatedBadge.badge_name,
    category: generatedBadge.category,
    glow_level: generatedBadge.glow_level,
    healing_comment: generatedBadge.healing_comment,
    glow_reason: generatedBadge.glow_reason,
    created_at: createdAt,
    display_date: generatedBadge.display_date,
  };

  writeBadges([badgeToSave, ...badges]);
  achievementText = "";
  selectedCategory = null;
  formMessage = "";
  exportMessage = "";
  regenerateCount = 0;
  setView("wall");
}

function requestRemoveBadge(id) {
  pendingRemoveId = id;
  render();
}

function cancelRemoveBadge() {
  pendingRemoveId = "";
  render();
}

function confirmRemoveBadge() {
  if (!pendingRemoveId) return;

  writeBadges(badges.filter((badge) => badge.id !== pendingRemoveId));
  pendingRemoveId = "";
  toastMessage = "这枚小徽章已经移下墙啦。";
  render();
}

function createHeader(rightLabel, rightView) {
  return `
    <header class="topbar">
      <button class="brand" data-view="home" type="button">闪光日记</button>
      <button class="nav-link" data-view="${rightView}" type="button">${rightLabel}</button>
    </header>
  `;
}

function createBadgeCard(badge, compact = false) {
  if (compact) {
    return `
      <button class="recent-badge" data-view="wall" type="button">
        <span class="recent-icon">${badge.badge_icon}</span>
        <span>${badge.badge_name}</span>
        <span class="recent-date">${badge.display_date.slice(5)}</span>
      </button>
    `;
  }

  return `
    <article class="badge-card">
      <div class="badge-tape" aria-hidden="true"></div>
      <div class="badge-icon-wrap">
        <div class="badge-icon">${badge.badge_icon}</div>
      </div>
      <h3>${badge.badge_name}</h3>
      <p class="refined-text">“${badge.refined_text}”</p>
      <p class="healing-comment">${badge.healing_comment}</p>
      <p class="reason"><span>闪光理由：</span>${badge.glow_reason}</p>
      <p class="meta"><span>${badge.category}</span><span>${badge.glow_level}</span><span>${badge.display_date}</span></p>
      ${
        currentView === "wall"
          ? `<div class="card-actions">
              <button class="text-button" data-export-id="${badge.id}" type="button">导出图片</button>
              <button class="text-button" data-remove-id="${badge.id}" type="button">移下墙</button>
            </div>`
          : ""
      }
    </article>
  `;
}

function renderHome() {
  const recentBadges = sortBadges(badges).slice(0, 3);

  return `
    ${createHeader("我的闪光墙", "wall")}
    <main class="page home-page">
      <section class="intro">
        <span class="intro-sticker intro-sticker-left" aria-hidden="true">✦</span>
        <span class="intro-sticker intro-sticker-right" aria-hidden="true">✧</span>
        <p class="eyebrow">今天也辛苦啦</p>
        <h1>来记录一个小小胜利吧 ✨</h1>
        <p>不知道写什么？可以从这些小事开始：</p>
      </section>

      <section class="tag-panel" aria-label="提示标签">
        ${promptTags.map((tag) => `<button class="pill" type="button">${tag}</button>`).join("")}
      </section>

      <section class="input-section">
        <label for="achievement">写下今天一个值得奖励自己的小事</label>
        <textarea id="achievement" placeholder="例如：今天终于改完了那份 PPT"></textarea>

        <div class="category-row">
          <p class="field-label">选择事情类别</p>
          <div class="category-list">
            ${categories.map((category) => `<button class="category ${category === selectedCategory ? "active" : ""}" data-category="${category}" type="button">${category}</button>`).join("")}
          </div>
        </div>

        ${formMessage ? `<p class="form-message">${formMessage}</p>` : ""}
        <button class="primary-action" data-action="generate" type="button" ${isGenerating ? "disabled" : ""}><span class="button-badge" aria-hidden="true">🏅</span>${isGenerating ? "正在生成小徽章…" : "生成我的小徽章"}</button>
      </section>

      <section class="recent-section">
        <div class="section-heading">
          <h2>最近上墙的小徽章</h2>
        </div>
        <div class="recent-list">
          ${
            recentBadges.length
              ? recentBadges.map((badge) => createBadgeCard(badge, true)).join("")
              : '<p class="empty-state compact-empty">这里还空空的，等一枚小徽章来上墙～</p>'
          }
        </div>
      </section>
    </main>
    <footer class="storage-note">当前小徽章会保存在本设备浏览器中，换设备后暂时不会同步。</footer>
  `;
}

function renderResult() {
  const badge = generatedBadge || sampleBadges[0];

  return `
    ${createHeader("我的闪光墙", "wall")}
    <main class="page result-page">
      <section class="center-title">
        <h1>你的小徽章生成啦 ✨</h1>
        <p>这件小事，值得被认真奖励一下。</p>
      </section>

      <div class="result-card-wrap">
        ${createBadgeCard(badge)}
      </div>

      <div class="result-actions">
        <button class="primary-action" data-action="pin" type="button">上墙啦</button>
        <div class="secondary-actions">
          <button class="secondary-action" data-action="export" type="button">导出图片</button>
          <button class="ghost-action" data-action="regenerate" type="button" ${isRegenerating ? "disabled" : ""}>${isRegenerating ? "正在换一个说法…" : "换一个说法"}</button>
        </div>
        ${exportMessage ? `<p class="form-message">${exportMessage}</p>` : ""}
        <button class="inline-link" data-action="continue" type="button">继续记录一个小闪光</button>
      </div>
    </main>
  `;
}

function renderWall() {
  const sortedBadges = sortBadges(badges);
  const visibleBadges =
    activeWallCategory === "全部"
      ? sortedBadges
      : sortedBadges.filter((badge) => badge.category === activeWallCategory);
  const emptyText =
    badges.length === 0
      ? "这里还空空的，等一枚小徽章来上墙～"
      : "这个分类还没有小徽章，去记录一个新的闪光吧～";

  return `
    ${createHeader("记录闪光", "home")}
    <main class="page wall-page">
      <section class="wall-hero">
        <span class="wall-spark wall-spark-left" aria-hidden="true">✦</span>
        <span class="wall-spark wall-spark-right" aria-hidden="true">✧</span>
        <h1>我的闪光墙 ✨</h1>
        <p class="wall-stats"><span>已收集 ${badges.length} 枚小徽章</span><span>记录 ${countGlowDays(badges)} 个闪光日</span></p>
      </section>

      <section class="category-list wall-filters" aria-label="分类筛选">
        ${["全部", "学习", "工作", "生活", "健康", "情绪"].map((category) => `<button class="category ${category === activeWallCategory ? "active" : ""}" data-wall-category="${category}" type="button">${category}</button>`).join("")}
      </section>

      <section class="badge-grid">
        ${
          visibleBadges.length
            ? visibleBadges.map((badge) => createBadgeCard(badge)).join("")
            : `<div class="empty-state wall-empty"><div class="empty-illustration" aria-hidden="true">🌟</div><p>${emptyText}</p><button class="inline-link" data-view="home" type="button">去记录今天的小闪光</button></div>`
        }
      </section>
      ${toastMessage ? `<p class="toast-message">${toastMessage}</p>` : ""}
      ${
        pendingRemoveId
          ? `<div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="移下墙确认">
              <div class="confirm-modal">
                <p>确定要把这枚小徽章移下墙吗？</p>
                <div class="confirm-actions">
                  <button class="ghost-action" data-action="cancel-remove" type="button">再看看</button>
                  <button class="primary-action small-action" data-action="confirm-remove" type="button">移下墙</button>
                </div>
              </div>
            </div>`
          : ""
      }
    </main>
    <footer class="storage-note">当前小徽章会保存在本设备浏览器中，换设备后暂时不会同步。</footer>
  `;
}

function render() {
  const app = document.querySelector("#app");
  const views = {
    home: renderHome,
    result: renderResult,
    wall: renderWall,
  };

  app.innerHTML = views[currentView]();

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });

  const textarea = document.querySelector("#achievement");
  if (textarea) {
    textarea.value = achievementText;
    textarea.addEventListener("input", (event) => {
      achievementText = event.target.value;
      formMessage = "";
      document.querySelector(".form-message")?.remove();
    });
  }

  document.querySelectorAll(".pill").forEach((button) => {
    button.addEventListener("click", () => {
      achievementText = button.textContent.trim();
      formMessage = "";
      render();
    });
  });

  document.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedCategory = selectedCategory === button.dataset.category ? null : button.dataset.category;
      render();
    });
  });

  document.querySelectorAll("[data-wall-category]").forEach((button) => {
    button.addEventListener("click", () => {
      activeWallCategory = button.dataset.wallCategory;
      toastMessage = "";
      render();
    });
  });

  const generateButton = document.querySelector("[data-action='generate']");
  if (generateButton) {
    generateButton.addEventListener("click", handleGenerate);
  }

  const pinButton = document.querySelector("[data-action='pin']");
  if (pinButton) {
    pinButton.addEventListener("click", handlePinBadge);
  }

  const regenerateButton = document.querySelector("[data-action='regenerate']");
  if (regenerateButton) {
    regenerateButton.addEventListener("click", handleRegenerate);
  }

  const exportButton = document.querySelector("[data-action='export']");
  if (exportButton) {
    exportButton.addEventListener("click", handleExportBadge);
  }

  document.querySelectorAll("[data-remove-id]").forEach((button) => {
    button.addEventListener("click", () => requestRemoveBadge(button.dataset.removeId));
  });

  document.querySelectorAll("[data-export-id]").forEach((button) => {
    button.addEventListener("click", () => handleExportWallBadge(button.dataset.exportId));
  });

  const cancelRemoveButton = document.querySelector("[data-action='cancel-remove']");
  if (cancelRemoveButton) {
    cancelRemoveButton.addEventListener("click", cancelRemoveBadge);
  }

  const confirmRemoveButton = document.querySelector("[data-action='confirm-remove']");
  if (confirmRemoveButton) {
    confirmRemoveButton.addEventListener("click", confirmRemoveBadge);
  }

  const continueButton = document.querySelector("[data-action='continue']");
  if (continueButton) {
    continueButton.addEventListener("click", () => {
      achievementText = "";
      formMessage = "";
      exportMessage = "";
      regenerateCount = 0;
      setView("home");
    });
  }
}

render();
