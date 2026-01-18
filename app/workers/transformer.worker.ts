import { env, pipeline } from "@huggingface/transformers";

env.useBrowserCache = true;

let textGenerator: any = null;
let isInitializing = false;
let initPromise: Promise<void> | null = null;
const model = "HuggingFaceTB/SmolLM2-360M-Instruct"; // Replace with your desired model name

// Initialize the model
async function initializeModel() {
  if (textGenerator) return;
  if (isInitializing) return initPromise;

  isInitializing = true;
  initPromise = (async () => {
    try {
      console.log(`Initializing ${model} model...`);
      textGenerator = await pipeline("text-generation", model, {
        device: "webgpu",
        // dtype: "fp16",
      });

      // 🔥 Warm-up (VERY IMPORTANT)
      await textGenerator("Hello", {
        max_new_tokens: 1,
        do_sample: false,
      });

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
      const { message, maxLength = 512 } = payload;

      await initializeModel();
      const messages = [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: message },
      ];

      const prompt = textGenerator.tokenizer.apply_chat_template(messages, {
        tokenize: false,
        add_generation_prompt: true,
      });
      //          const prompt = `
      // You are a helpful assistant.

      // User: ${message}
      // Assistant:
      // `;
      const output = await textGenerator(prompt, {
        do_sample: true,
        max_new_tokens: maxLength,
        temperature: 0.7,

        return_full_text: false,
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
    console.log("Error in worker:", error);
    self.postMessage({
      type: "ERROR",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
