import { getAiFallbackBadgeResult, parseAndValidateAiBadgeOutput } from "./validateBadgeJson.js";
import { generateBadgeWithDeepSeek } from "./providers/deepseek.js";
import { generateBadgeWithMock } from "./providers/mock.js";

const providers = {
  deepseek: generateBadgeWithDeepSeek,
  mock: generateBadgeWithMock,
};

function createBadgeResult(data, source) {
  return {
    ...data,
    source,
  };
}

function shouldUseMockFallback(error) {
  return (
    error?.fallback === "mock" ||
    error?.code === "deepseek_not_configured" ||
    error?.code === "ai_request_failed" ||
    error?.code === "deepseek_request_failed" ||
    error?.code === "deepseek_empty_output" ||
    error?.code === "deepseek_server_error" ||
    error instanceof TypeError
  );
}

function createMockFallbackResult(input, source) {
  const mockOutput = generateBadgeWithMock(input);
  const validatedMock = parseAndValidateAiBadgeOutput(mockOutput);

  if (validatedMock.ok) {
    return createBadgeResult(validatedMock.data, source);
  }

  return createBadgeResult(getAiFallbackBadgeResult(), `${source}:invalid_mock`);
}

export async function generateBadgeWithAI(input) {
  const providerName = import.meta.env?.VITE_AI_PROVIDER || "deepseek";
  const provider = providers[providerName] || providers.mock;

  try {
    const rawOutput = await provider(input);
    const validated = parseAndValidateAiBadgeOutput(rawOutput);

    if (!validated.ok) {
      if (providerName !== "mock") {
        return createMockFallbackResult(input, "mock:invalid_json_fallback");
      }

      return createBadgeResult(getAiFallbackBadgeResult(), `${providerName}:invalid_json`);
    }

    return createBadgeResult(validated.data, providerName);
  } catch (error) {
    if (providerName !== "mock" && shouldUseMockFallback(error)) {
      return createMockFallbackResult(input, "mock:fallback");
    }

    return createBadgeResult(getAiFallbackBadgeResult(), `${providerName}:fallback`);
  }
}
