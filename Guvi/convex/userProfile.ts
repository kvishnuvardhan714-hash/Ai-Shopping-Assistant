import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Get user profile
export const getUserProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    return await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
  },
});

// Create or update user profile
export const updateUserProfile = mutation({
  args: {
    preferences: v.object({
      budgetRange: v.object({
        min: v.number(),
        max: v.number(),
      }),
      preferredCategories: v.array(v.string()),
      preferredBrands: v.array(v.string()),
      sizes: v.object({
        clothing: v.optional(v.string()),
        shoes: v.optional(v.string()),
      }),
      style: v.array(v.string()),
      occasions: v.array(v.string()),
      colors: v.array(v.string()),
    }),
    shippingAddress: v.object({
      city: v.string(),
      state: v.string(),
      pincode: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (existingProfile) {
      await ctx.db.patch(existingProfile._id, {
        preferences: args.preferences,
        shippingAddress: args.shippingAddress,
      });
      return existingProfile._id;
    } else {
      return await ctx.db.insert("userProfiles", {
        userId,
        preferences: args.preferences,
        shippingAddress: args.shippingAddress,
        purchaseHistory: [],
        searchHistory: [],
      });
    }
  },
});

// Add to search history
export const addToSearchHistory = mutation({
  args: {
    query: v.string(),
    resultCount: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (profile) {
      const newSearchEntry = {
        query: args.query,
        timestamp: Date.now(),
        resultCount: args.resultCount,
      };

      const updatedSearchHistory = [...profile.searchHistory, newSearchEntry].slice(-50); // Keep last 50 searches

      await ctx.db.patch(profile._id, {
        searchHistory: updatedSearchHistory,
      });
    }
  },
});

// Initialize default user profile
export const initializeUserProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!existingProfile) {
      return await ctx.db.insert("userProfiles", {
        userId,
        preferences: {
          budgetRange: { min: 500, max: 10000 },
          preferredCategories: [],
          preferredBrands: [],
          sizes: {},
          style: [],
          occasions: [],
          colors: [],
        },
        shippingAddress: {
          city: "",
          state: "",
          pincode: "",
        },
        purchaseHistory: [],
        searchHistory: [],
      });
    }

    return existingProfile._id;
  },
});
