import { Client } from "@neondatabase/serverless";
import axios from "axios";
import Groq from "groq-sdk";

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export const makeGroqCall = async (prompt, maxTokens = 4096) => {
  try {
    // Validate API key
    if (!process.env.GROQ_API_KEY) {
      throw new Error("GROQ_API_KEY environment variable not set");
    }

    // Check prompt size and truncate if necessary
    const estimatedTokens = Math.ceil(prompt.length / 4);

    let adjustedPrompt = prompt;
    let adjustedMaxTokens = maxTokens;

    // If prompt is too large, truncate
    if (estimatedTokens > 30000) {
      console.log(`Large prompt detected: ~${estimatedTokens} tokens. Truncating...`);

      const parts = prompt.split("\n");
      const headerParts = parts.slice(0, 20).join("\n");
      const footerParts = parts.slice(-10).join("\n");

      adjustedPrompt = `${headerParts}\n\n[... Data truncated due to size ...]\n\n${footerParts}`;
      adjustedMaxTokens = Math.min(maxTokens, 4000);
    }

    // Ensure max_tokens is positive
    if (adjustedMaxTokens <= 0) {
      adjustedMaxTokens = 1000;
    }

    const response = await groq.chat.completions.create({
      messages: [{ role: "user", content: adjustedPrompt }],
      model: "openai/gpt-oss-120b",
      max_tokens: adjustedMaxTokens,
      temperature: 0.1,
    });

    if (!response.choices[0]?.message?.content) {
      throw new Error("Invalid response from Groq API");
    }

    return response.choices[0].message.content;
  } catch (error) {
    console.error("Groq API error:", error);
    throw new Error("Failed to get LLM response");
  }
};

export const llmClient = {
  generateResponse: makeGroqCall,
  makeGroqCall,
};
