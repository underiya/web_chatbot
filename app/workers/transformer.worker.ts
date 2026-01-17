import { pipeline } from "@huggingface/transformers";

let textGenerator: any = null;
let isInitializing = false;
let initPromise: Promise<void> | null = null;
const model = "Xenova/Qwen1.5-0.5B-Chat";

// Initialize the model
async function initializeModel() {
  if (textGenerator) return;
  if (isInitializing) return initPromise;

  isInitializing = true;
  initPromise = (async () => {
    try {
      console.log(`Initializing ${model} model...`);
      textGenerator = await pipeline("text-generation", model, { dtype: "q4" });
      console.log("Model initialized successfully");
      isInitializing = false;
    } catch (error) {
      console.error("Failed to initialize model:", error);
      isInitializing = false;
      throw error;
    }
  })();

  return initPromise;
}

// Handle messages from the main thread
self.onmessage = async (event: MessageEvent) => {
  const { type, payload } = event.data;

  try {
    if (type === "INIT") {
      await initializeModel();
      self.postMessage({ type: "INIT_COMPLETE", success: true });
    } else if (type === "GENERATE_TEXT") {
      const { message, maxLength = 256 } = payload;

      await initializeModel();

      const output = await textGenerator(message, {
        max_new_tokens: maxLength,
        temperature: 0.7,
      });

      const generatedText = output[0]?.generated_text || "";
      self.postMessage({
        type: "GENERATION_COMPLETE",
        text: generatedText,
      });
    } else if (type === "GET_STATUS") {
      self.postMessage({
        type: "STATUS",
        isReady: !!textGenerator,
        isInitializing,
      });
    }
  } catch (error) {
    self.postMessage({
      type: "ERROR",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
