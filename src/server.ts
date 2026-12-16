import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { createBedrockExtractor } from "./llm/bedrock.extractor.js";

// Единственото място, което създава реален Bedrock клиент.
const extractor = createBedrockExtractor({
  region: env.AWS_REGION,
  modelId: env.BEDROCK_MODEL_ID,
  timeoutMs: env.BEDROCK_TIMEOUT_MS,
});

createApp({ extractor }).listen(env.PORT, () => {
  console.log(`Scanner service listening on port ${env.PORT}`);
});
