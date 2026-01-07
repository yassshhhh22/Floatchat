export class SystemHandlers {
  async handle(intent, entities, sessionContext) {
    try {
      switch (intent) {
        case "HELP":
          return await this.handleHelp(entities, sessionContext);

        case "UNKNOWN":
          return await this.handleUnknown(entities, sessionContext);

        default:
          return this.createSystemResponse(
            "I encountered an unexpected system request. Please try again.",
            intent
          );
      }
    } catch (error) {
      console.error(`System handler error for ${intent}:`, error);
      return this.createSystemResponse(
        "Something went wrong. Please try again.",
        intent
      );
    }
  }

  async handleHelp(entities, sessionContext) {
    const helpResponse = `# Welcome to FloatChat - Your Ocean Data Assistant! 🌊

I can help you explore ARGO float oceanographic data. Here's what I can do:

## 📊 **Data Queries**
- **Float Information**: "Tell me about float 4901412"
- **Profile Data**: "Show me cycle 150 data for float 4901412"  
- **Measurements**: "Get temperature data for float 4901412"
- **Multiple Parameters**: "Show me temp, salinity and pressure for float 4901412"

## 🗺️ **Location Searches**
- **Regional**: "Find floats in the Arabian Sea"
- **Coordinates**: "Show floats near 20N 65E within 300km"
- **Smart Regions**: I can understand ocean regions and find appropriate coordinates

## ⏰ **Time-Based Queries**  
- **Recent Data**: "Show data from the last 6 months"
- **Specific Periods**: "Get measurements from March 2024"
- **Active Floats**: "Which floats are currently active?"

## 🔍 **Analysis & Comparison**
- **Compare Floats**: "Compare temperature between float 4901412 and 5906468"
- **Data Quality**: "What's the data quality for float 4901412?"
- **Status Check**: "Is float 4901412 still transmitting?"

## 💡 **Pro Tips**
- Use 7-digit float numbers (e.g., 4901412)
- Mention specific parameters: temperature, salinity, pressure
- I understand natural language - ask conversationally!
- Try regional names like "Arabian Sea", "Bay of Bengal"

## 🌊 **Available Ocean Regions**
- Arabian Sea, Bay of Bengal, Indian Ocean
- Equatorial Indian Ocean, Southern Ocean
- And many more ocean regions!

Just ask me anything about ARGO float data in natural language! 🚀`;

    return this.createSystemResponse(helpResponse, "HELP", true);
  }

  async handleUnknown(entities, sessionContext) {
    const suggestions = this.generateSuggestions(sessionContext);

    const unknownResponse = `I didn't quite understand your request. 🤔

Here are some things you can try:

**🔍 Search for float data:**
- "Tell me about float 4901412"
- "Show me temperature data for float 4901412"

**🗺️ Explore by location:**
- "Find floats in the Arabian Sea"
- "Show floats near 20N 65E"

**📊 Get specific measurements:**
- "Get salinity data for float 4901412 cycle 150"
- "Compare temperature between two floats"

**❓ Need help?**
Type "help" for a complete guide to what I can do!

${
  suggestions.length > 0
    ? `\n**💡 Based on your recent queries:**\n${suggestions.join("\n")}`
    : ""
}`;

    return this.createSystemResponse(unknownResponse, "UNKNOWN", false);
  }

  generateSuggestions(sessionContext) {
    const suggestions = [];

    // Analyze recent context for smart suggestions
    if (sessionContext?.lastEntities?.platform_number) {
      const platform = sessionContext.lastEntities.platform_number;
      suggestions.push(`- "Show me more data for float ${platform}"`);
      suggestions.push(`- "Get profile data for float ${platform}"`);
    }

    if (sessionContext?.lastEntities?.region) {
      const region = sessionContext.lastEntities.region;
      suggestions.push(`- "Find more floats in ${region}"`);
      suggestions.push(`- "Get temperature data from ${region}"`);
    }

    // Default suggestions if no context
    if (suggestions.length === 0) {
      suggestions.push('- "Tell me about float 4901412"');
      suggestions.push('- "Find floats in the Arabian Sea"');
      suggestions.push('- "Show me recent data"');
    }

    return suggestions;
  }

  createSystemResponse(message, intent, isHelp = false) {
    return {
      success: true,
      response: message,
      intent,
      handler_type: "system",
      enhanced: false,
      system_type: isHelp ? "help" : "guidance",
      context: {
        query_type: "system_response",
        intent,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

// Export singleton instance
export const systemHandlers = new SystemHandlers();
