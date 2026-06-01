export const AI_BADGE_FIELDS = [
  "input_status",
  "refined_text",
  "badge_icon",
  "badge_name",
  "category",
  "glow_level",
  "healing_comment",
  "glow_reason",
  "clarification_question",
];

export const FALLBACK_MESSAGE = "小徽章刚刚走神了，再试一次吧～";

export const VALID_INPUT_STATUSES = ["valid", "transformable", "need_clarification"];
export const VALID_CATEGORIES = ["学习", "工作", "生活", "健康", "情绪"];
export const VALID_GLOW_LEVELS = ["小小闪光", "认真发光", "很了不起", "超级闪亮", "隐藏小彩蛋"];

export const VALID_BADGE_ICONS = [
  "📚",
  "📖",
  "✏️",
  "📝",
  "🌟",
  "🔖",
  "💻",
  "📄",
  "📊",
  "☕",
  "✅",
  "🗂️",
  "🏠",
  "🧹",
  "🌷",
  "🧺",
  "🍚",
  "🪴",
  "🌙",
  "☀️",
  "🏃",
  "💧",
  "🥗",
  "🧘",
  "✨",
  "☁️",
  "🌈",
  "🫧",
  "🕯️",
  "🧸",
  "🏅",
  "🕊️",
];

export const invalidAiOutputSamples = {
  missingBadgeName: {
    input_status: "valid",
    refined_text: "今天早睡了",
    badge_icon: "🌙",
    category: "健康",
    glow_level: "认真发光",
    healing_comment: "今天的你，也有好好照顾自己。",
    glow_reason: "因为愿意早点休息，本身就是一种温柔的自律。",
    clarification_question: "",
  },
  invalidCategory: {
    input_status: "valid",
    refined_text: "今天跑步了",
    badge_icon: "🏃",
    badge_name: "跑步小星星",
    category: "运动",
    glow_level: "认真发光",
    healing_comment: "你认真照顾了自己的身体。",
    glow_reason: "因为愿意动起来，本身就是对身体的温柔照顾。",
    clarification_question: "",
  },
  invalidGlowLevel: {
    input_status: "valid",
    refined_text: "今天完成了报告",
    badge_icon: "☕",
    badge_name: "报告完成星",
    category: "工作",
    glow_level: "史诗级",
    healing_comment: "这份推进感，值得被好好记下。",
    glow_reason: "因为你把一件具体的工作稳稳收尾了。",
    clarification_question: "",
  },
  plainText: "今天早睡了，给你一枚早睡小月亮。",
  invalidBadgeIcon: {
    input_status: "valid",
    refined_text: "今天没有内耗",
    badge_icon: "💀",
    badge_name: "内耗暂停键",
    category: "情绪",
    glow_level: "很了不起",
    healing_comment: "你没有苛责自己，这就是小胜利。",
    glow_reason: "因为没有继续消耗自己，已经是在保护心里的光。",
    clarification_question: "",
  },
  emptyObject: {},
};

function createFallbackResult(reason = "unknown_error") {
  return {
    ok: false,
    data: {
      input_status: "need_clarification",
      refined_text: "",
      badge_icon: "",
      badge_name: "",
      category: "",
      glow_level: "",
      healing_comment: "",
      glow_reason: "",
      clarification_question: FALLBACK_MESSAGE,
    },
    errors: [reason],
  };
}

function isBlank(value) {
  return value.trim() === "";
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasOnlyStringFields(value) {
  return AI_BADGE_FIELDS.every((field) => typeof value[field] === "string");
}

function hasAllRequiredFields(value) {
  return AI_BADGE_FIELDS.every((field) => Object.prototype.hasOwnProperty.call(value, field));
}

function isEmptyAiOutput(value) {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    (isPlainObject(value) && Object.keys(value).length === 0)
  );
}

function parseAiOutput(rawOutput) {
  if (isEmptyAiOutput(rawOutput)) {
    return { ok: false, error: "empty_output" };
  }

  if (typeof rawOutput === "string") {
    try {
      return { ok: true, data: JSON.parse(rawOutput) };
    } catch {
      return { ok: false, error: "json_parse_failed" };
    }
  }

  return { ok: true, data: rawOutput };
}

export function validateAiBadgeOutput(aiOutput) {
  if (isEmptyAiOutput(aiOutput)) {
    return createFallbackResult("empty_output");
  }

  if (!isPlainObject(aiOutput)) {
    return createFallbackResult("output_not_object");
  }

  if (!hasAllRequiredFields(aiOutput)) {
    return createFallbackResult("missing_required_field");
  }

  if (!hasOnlyStringFields(aiOutput)) {
    return createFallbackResult("invalid_field_type");
  }

  if (!VALID_INPUT_STATUSES.includes(aiOutput.input_status)) {
    return createFallbackResult("invalid_input_status");
  }

  if (aiOutput.input_status === "need_clarification") {
    if (isBlank(aiOutput.clarification_question)) {
      return createFallbackResult("missing_clarification_question");
    }

    if (aiOutput.category && !VALID_CATEGORIES.includes(aiOutput.category)) {
      return createFallbackResult("invalid_category");
    }

    if (aiOutput.glow_level && !VALID_GLOW_LEVELS.includes(aiOutput.glow_level)) {
      return createFallbackResult("invalid_glow_level");
    }

    if (aiOutput.badge_icon && !VALID_BADGE_ICONS.includes(aiOutput.badge_icon)) {
      return createFallbackResult("invalid_badge_icon");
    }

    return {
      ok: true,
      data: aiOutput,
      errors: [],
    };
  }

  if (!VALID_CATEGORIES.includes(aiOutput.category)) {
    return createFallbackResult("invalid_category");
  }

  if (!VALID_GLOW_LEVELS.includes(aiOutput.glow_level)) {
    return createFallbackResult("invalid_glow_level");
  }

  if (!VALID_BADGE_ICONS.includes(aiOutput.badge_icon)) {
    return createFallbackResult("invalid_badge_icon");
  }

  if (
    isBlank(aiOutput.refined_text) ||
    isBlank(aiOutput.badge_icon) ||
    isBlank(aiOutput.badge_name) ||
    isBlank(aiOutput.category) ||
    isBlank(aiOutput.glow_level) ||
    isBlank(aiOutput.healing_comment) ||
    isBlank(aiOutput.glow_reason)
  ) {
    return createFallbackResult("missing_badge_content");
  }

  return {
    ok: true,
    data: aiOutput,
    errors: [],
  };
}

export function parseAndValidateAiBadgeOutput(rawOutput) {
  const parsed = parseAiOutput(rawOutput);

  if (!parsed.ok) {
    return createFallbackResult(parsed.error);
  }

  return validateAiBadgeOutput(parsed.data);
}

export function getAiFallbackBadgeResult() {
  return createFallbackResult("manual_fallback").data;
}
