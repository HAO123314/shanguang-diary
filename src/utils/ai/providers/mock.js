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

function resolveCategory(text, category) {
  if (category && category !== "交给 AI 判断") {
    return category;
  }

  if (/学习|复习|作业|论文|单词|刷题|阅读|课程|答辩|开题|毕业设计|奖学金/.test(text)) return "学习";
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

export function generateBadgeWithMock(input) {
  const text = input.user_text.trim();
  const clarification = judgeInput(text);
  if (clarification) return clarification;

  const resolvedCategory = resolveCategory(text, input.selected_category);
  const preset = getCategoryPreset(resolvedCategory);
  const variant = input.regenerate ? 1 : 0;
  const isTransformable = /好累|很累|撑过去|没有崩溃|没有内耗/.test(text);
  const isDefense = /答辩/.test(text);
  const isStrongDefenseResult = /顺利.*答辩|答辩.*顺利|答辩.*通过|通过.*答辩|毕业答辩|论文答辩/.test(text);

  return {
    input_status: isTransformable ? "transformable" : "valid",
    refined_text: isTransformable && resolvedCategory === "情绪" ? `今天虽然不容易，但${text.replace(/^今天/, "")}` : text,
    badge_icon: preset.badge_icon,
    badge_name: isDefense ? pickVariant(["答辩完成星", "答辩星光章", "表达小星星"], variant) : pickVariant(preset.badge_names, variant),
    category: resolvedCategory,
    glow_level: isStrongDefenseResult ? "超级闪亮" : isDefense ? "很了不起" : preset.glow_level,
    healing_comment: isDefense ? pickVariant(["你把重要的一关认真走完了。", "这场认真准备后的表达，值得被记下。", "你带着紧张和疲惫，也完成了表达。"], variant) : pickVariant(preset.healing_comments, variant),
    glow_reason: isDefense ? pickVariant(["因为答辩需要准备、表达和承压，你还是稳稳完成了它。", "因为你把一个重要学习节点推进到了终点。", "因为你没有被压力拦住，而是把答辩认真完成了。"], variant) : pickVariant(preset.glow_reasons, variant),
    clarification_question: "",
  };
}
