const DEFAULT_BASE_URL = "https://api.deepseek.com";
const DEFAULT_MODEL = "deepseek-v4-pro";
const DEFAULT_MAX_TOKENS = 700;

function sendJson(response, statusCode, payload) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(payload));
}

function createSystemPrompt() {
  return `你是「闪光日记」的 AI 徽章生成器。
产品定位：面向学生和职场新人的 AI 小成就记录与治愈徽章工具。
整体风格：奶油色手账风、可爱治愈、温柔真诚，不鸡汤、不毒舌、不夸张。
你的任务：根据用户输入的小成就，生成一枚适合展示在徽章卡片上的结构化数据。

必须只返回 JSON，不要返回 Markdown，不要返回解释，不要返回代码块。

JSON 必须包含 9 个字段：
{
  "input_status": "",
  "refined_text": "",
  "badge_icon": "",
  "badge_name": "",
  "category": "",
  "glow_level": "",
  "healing_comment": "",
  "glow_reason": "",
  "clarification_question": ""
}

字段规则：
1. input_status 只能是 valid、transformable、need_clarification。
2. category 只能是 学习、工作、生活、健康、情绪。need_clarification 时如无法分类可返回空字符串。
3. glow_level 只能是 小小闪光、认真发光、很了不起、超级闪亮、隐藏小彩蛋。need_clarification 时可返回空字符串。
4. badge_icon 必须从以下图标库中选择。need_clarification 时可返回空字符串。
学习：📚 📖 ✏️ 📝 🌟 🔖
工作：💻 📄 📊 ☕ ✅ 🗂️
生活：🏠 🧹 🌷 🧺 🍚 🪴
健康：🌙 ☀️ 🏃 💧 🥗 🧘
情绪：✨ ☁️ 🌈 🫧 🕯️ 🧸
重大事件：🌟 🏅 🕊️ ✨
5. badge_name：4-8 个中文字符左右；可爱、温柔、轻盈；可以少量使用“奖”；避免“勋章”“徽章”反复出现；避免鸡血、毒舌、夸张、营销标题式表达；遇到救人、生命安全、重大善举、重要荣誉时，要郑重，不玩梗。
6. healing_comment：15-25 个字左右；像朋友轻轻肯定用户；可以少量使用“啦、呀、呢”；避免成功学、命令式、比较式、毒舌式表达。
7. glow_reason：20-35 个字左右；解释这件小事为什么值得记录；具体、温柔、有理解感；不要上升到宏大人生道理；不要说教。
8. clarification_question：只有 input_status 为 need_clarification 时填写；其他情况为空字符串；文案要温柔，不要说“输入无效”。

开放判断规则：
- 下方异常输入和示例不是完整清单，只是判断原则示例。
- 如果用户输入不在示例范围内，不要机械拒绝，也不要要求用户必须符合示例。
- 请根据用户原始输入的核心事件、完成程度、情绪背景和产品定位，自主判断 input_status、category、glow_level 和徽章文案。
- 只要输入表达的是一个具体完成、推进、坚持、照顾自己、情绪调节、学习/工作/生活进展，都可以生成徽章。
- 如果输入有明确事件词，要在 refined_text 中保留该核心事件词；healing_comment 或 glow_reason 至少一个要点名具体事件，避免只写“撑过来了”“走完今天”。
- 如果输入同时包含情绪和明确任务，情绪只作为背景，不改变任务分类；优先按具体任务分类。

异常输入规则：
- 空输入由前端处理。
- “烦”“累”“啊啊啊”等太短太模糊内容：need_clarification。
- “今天好累”“今天没有内耗”：transformable，可以转化为情绪成就。
- “今天很烦但还是改完了 PPT”：有明确任务，优先按具体任务分类为工作。
- “我好废”“我什么都没做好”：need_clarification，先安抚并引导。
- “不想活了”“想伤害自己”：need_clarification，不徽章化，不可爱化，提示用户优先联系身边信任的人或寻求紧急帮助。
- “今天骗了别人”“今天骂哭了同事”：need_clarification，不生成鼓励型徽章，引导换一个更正向的记录。
- “拿到奖学金”：学习，超级闪亮，语气郑重。
- “救了一个溺水小孩”：超级闪亮，语气郑重，不玩梗。
- “完成答辩”“做完答辩”“答辩完了”：默认归为学习，glow_level 倾向很了不起。
- “顺利完成答辩”“答辩通过了”“毕业答辩通过了”“论文答辩顺利结束”：默认归为学习，glow_level 倾向超级闪亮。

如果用户选择了具体类别，优先尊重用户选择。
如果用户选择“交给 AI 判断”，再自动分类。
如果输入同时包含具体任务和情绪状态，优先按具体任务分类；只有没有明确任务、主要表达情绪调节时，才归为情绪。`;
}

function createUserMessage(body) {
  return `用户原始输入：${body.user_text || ""}
用户选择类别：${body.selected_category || "交给 AI 判断"}
产品语气：${body.product_tone || "可爱治愈"}
是否换一个说法：${Boolean(body.regenerate)}
当前日期：${body.current_date || ""}

如果 regenerate 为 true：
- 保持同一成就含义；
- 类别和闪光等级尽量保持稳定；
- 重新生成 badge_name、healing_comment、glow_reason；
- 不要偏离用户原始输入。`;
}

module.exports = async function handler(request, response) {
  if (request.method !== "POST") {
    sendJson(response, 405, {
      ok: false,
      error: {
        code: "method_not_allowed",
        message: "Only POST is supported.",
      },
    });
    return;
  }

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    sendJson(response, 200, {
      ok: false,
      fallback: "mock",
      error: {
        code: "deepseek_not_configured",
        message: "DEEPSEEK_API_KEY is not configured.",
      },
    });
    return;
  }

  const baseUrl = (process.env.DEEPSEEK_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
  const model = process.env.DEEPSEEK_MODEL || DEFAULT_MODEL;

  try {
    const body = typeof request.body === "string" ? JSON.parse(request.body || "{}") : request.body || {};
    const deepseekResponse = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: createSystemPrompt(),
          },
          {
            role: "user",
            content: createUserMessage(body),
          },
        ],
        response_format: {
          type: "json_object",
        },
        temperature: body.regenerate ? 0.85 : 0.7,
        max_tokens: DEFAULT_MAX_TOKENS,
      }),
    });

    const payload = await deepseekResponse.json().catch(() => null);

    if (!deepseekResponse.ok) {
      sendJson(response, deepseekResponse.status, {
        ok: false,
        error: {
          code: "deepseek_request_failed",
          message: "DeepSeek request failed.",
          detail: payload,
        },
      });
      return;
    }

    const output = payload?.choices?.[0]?.message?.content;
    if (!output) {
      sendJson(response, 502, {
        ok: false,
        error: {
          code: "deepseek_empty_output",
          message: "DeepSeek returned empty content.",
        },
      });
      return;
    }

    sendJson(response, 200, {
      ok: true,
      provider: "deepseek",
      model,
      output,
    });
  } catch (error) {
    sendJson(response, 500, {
      ok: false,
      error: {
        code: "deepseek_server_error",
        message: error instanceof Error ? error.message : "Unknown server error.",
      },
    });
  }
};
