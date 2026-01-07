export const config = {
  port: process.env.PORT || 8080,
  nodeEnv: process.env.NODE_ENV || "development",
  dbUrl: process.env.DB_URL,
  huggingfaceApiKey: process.env.HUGGINGFACE_API_KEY,
  groqApiKey: process.env.GROQ_API_KEY,
  chromaDbUrl: process.env.CHROMA_DB_URL,
  chromaApiKey: process.env.CHROMA_API_KEY,
  chromaTenant: process.env.CHROMA_TENANT,
  chromaDatabase: process.env.CHROMA_DATABASE,
};
