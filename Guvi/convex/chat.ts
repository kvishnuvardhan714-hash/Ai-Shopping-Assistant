import { query, mutation, action, internalQuery, internalMutation, internalAction } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api, internal } from "./_generated/api";

// Get conversation history for a user
export const getConversation = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const conversation = await ctx.db
      .query("conversations")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    return conversation;
  },
});

// Send a message and get AI response
export const sendMessage = mutation({
  args: {
    userId: v.id("users"),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    
    // Get or create conversation
    let conversation = await ctx.db
      .query("conversations")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    const userMessage = {
      role: "user" as const,
      content: args.message,
      timestamp: now,
    };

    if (!conversation) {
      // Create new conversation
      const conversationId = await ctx.db.insert("conversations", {
        userId: args.userId,
        messages: [userMessage],
        isActive: true,
        lastActivity: now,
      });
      
      // Schedule AI response
      await ctx.scheduler.runAfter(0, internal.chat.generateAIResponse, {
        conversationId,
        userMessage: args.message,
        userId: args.userId,
      });
      
      return conversationId;
    } else {
      // Add message to existing conversation
      const updatedMessages = [...conversation.messages, userMessage];
      
      await ctx.db.patch(conversation._id, {
        messages: updatedMessages,
        lastActivity: now,
      });

      // Schedule AI response
      await ctx.scheduler.runAfter(0, internal.chat.generateAIResponse, {
        conversationId: conversation._id,
        userMessage: args.message,
        userId: args.userId,
      });

      return conversation._id;
    }
  },
});

// Generate AI response using OpenAI
export const generateAIResponse = internalAction({
  args: {
    conversationId: v.id("conversations"),
    userMessage: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user profile and conversation context
    const userProfile = await ctx.runQuery(internal.chat.getUserContext, {
      userId: args.userId,
    });

    const conversation = await ctx.runQuery(internal.chat.getConversationById, {
      conversationId: args.conversationId,
    });

    if (!conversation) return;

    // Prepare context for AI
    const systemPrompt = `You are an intelligent shopping assistant for an e-commerce platform. Your role is to help customers find products that match their needs, preferences, and budget.

User Profile:
${userProfile ? `
- Budget Range: ₹${userProfile.preferences.budgetRange.min} - ₹${userProfile.preferences.budgetRange.max}
- Preferred Categories: ${userProfile.preferences.preferredCategories.join(", ")}
- Preferred Brands: ${userProfile.preferences.preferredBrands.join(", ")}
- Style Preferences: ${userProfile.preferences.style.join(", ")}
- Shipping Location: ${userProfile.shippingAddress.city}, ${userProfile.shippingAddress.state}
- Clothing Size: ${userProfile.preferences.sizes.clothing || "Not specified"}
- Shoe Size: ${userProfile.preferences.sizes.shoes || "Not specified"}
` : "No user profile available"}

Guidelines:
1. Be conversational, friendly, and helpful
2. Ask clarifying questions to understand customer needs better
3. Provide specific product recommendations with reasoning
4. Consider budget constraints and shipping locations
5. Explain why you're recommending specific products
6. Help with size and fit guidance
7. Compare products when asked
8. Handle queries about returns, exchanges, and shipping
9. Maintain conversation context and remember previous discussions
10. If you need to search for products, be specific about search criteria

Current conversation context: The user just said "${args.userMessage}"

Respond naturally and helpfully. If you need to recommend products, mention that you'll search for suitable options.`;

    // Prepare conversation history
    const messages = [
      { role: "system", content: systemPrompt },
      ...conversation.messages.slice(-10).map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
    ];

    try {
      // Call OpenAI API
      const response = await fetch(`${process.env.CONVEX_OPENAI_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.CONVEX_OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4.1-nano",
          messages,
          max_tokens: 500,
          temperature: 0.7,
        }),
      });

      const data = await response.json();
      const aiResponse = data.choices[0].message.content;

      // Check if we need to search for products based on the user message
      const productRecommendations = await ctx.runAction(internal.chat.analyzeAndRecommendProducts, {
        userMessage: args.userMessage,
        userId: args.userId,
      });

      // Add AI response to conversation
      await ctx.runMutation(internal.chat.addAIResponse, {
        conversationId: args.conversationId,
        response: aiResponse,
        productRecommendations: productRecommendations as any,
      });

    } catch (error) {
      console.error("Error generating AI response:", error);
      
      // Fallback response
      await ctx.runMutation(internal.chat.addAIResponse, {
        conversationId: args.conversationId,
        response: "I apologize, but I'm having trouble processing your request right now. Could you please try again?",
        productRecommendations: [] as any,
      });
    }
  },
});

// Analyze user message and recommend products
export const analyzeAndRecommendProducts = internalAction({
  args: {
    userMessage: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, args): Promise<string[]> => {
    const message = args.userMessage.toLowerCase();
    
    // Extract search criteria from user message
    let searchCriteria: any = {};
    
    // Category detection
    if (message.includes("saree") || message.includes("sari")) {
      searchCriteria.category = "Traditional Wear";
      searchCriteria.searchTerm = "saree";
    } else if (message.includes("lehenga")) {
      searchCriteria.category = "Traditional Wear";
      searchCriteria.searchTerm = "lehenga";
    } else if (message.includes("kurta")) {
      searchCriteria.category = "Traditional Wear";
      searchCriteria.searchTerm = "kurta";
    } else if (message.includes("dress")) {
      searchCriteria.searchTerm = "dress";
    } else if (message.includes("jeans")) {
      searchCriteria.category = "Casual Wear";
      searchCriteria.searchTerm = "jeans";
    } else if (message.includes("blazer") || message.includes("formal")) {
      searchCriteria.category = "Formal Wear";
      searchCriteria.searchTerm = "blazer";
    }

    // Price extraction
    const priceMatch = message.match(/under\s+(?:₹|rs\.?\s*)?(\d+)/i);
    if (priceMatch) {
      searchCriteria.maxPrice = parseInt(priceMatch[1]);
    }

    // Occasion detection
    if (message.includes("wedding")) {
      searchCriteria.occasion = "Wedding";
    } else if (message.includes("party")) {
      searchCriteria.occasion = "Party";
    } else if (message.includes("office") || message.includes("work")) {
      searchCriteria.occasion = "Formal";
    }

    // If we have search criteria, search for products
    if (searchCriteria.searchTerm || searchCriteria.category) {
      const products = await ctx.runQuery(api.products.searchProducts, {
        searchTerm: searchCriteria.searchTerm || "",
        category: searchCriteria.category,
        maxPrice: searchCriteria.maxPrice,
        limit: 5,
      });

      return products.map((p: any) => p._id as string);
    }

    return [];
  },
});

// Internal queries and mutations
export const getUserContext = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();
  },
});

export const getConversationById = internalQuery({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.conversationId);
  },
});

export const addAIResponse = internalMutation({
  args: {
    conversationId: v.id("conversations"),
    response: v.string(),
    productRecommendations: v.array(v.id("products")),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) return;

    const aiMessage = {
      role: "assistant" as const,
      content: args.response,
      timestamp: Date.now(),
      productRecommendations: args.productRecommendations.length > 0 ? args.productRecommendations : undefined,
    };

    const updatedMessages = [...conversation.messages, aiMessage];

    await ctx.db.patch(args.conversationId, {
      messages: updatedMessages,
      lastActivity: Date.now(),
    });
  },
});

// Clean up old conversations (older than 24 hours)
export const cleanupOldConversations = mutation({
  args: {},
  handler: async (ctx) => {
    const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
    
    const oldConversations = await ctx.db
      .query("conversations")
      .filter((q) => q.lt(q.field("lastActivity"), twentyFourHoursAgo))
      .collect();

    for (const conversation of oldConversations) {
      await ctx.db.patch(conversation._id, { isActive: false });
    }

    return { cleaned: oldConversations.length };
  },
});
