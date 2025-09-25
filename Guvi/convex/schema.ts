import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // Product catalog
  products: defineTable({
    name: v.string(),
    description: v.string(),
    category: v.string(),
    subcategory: v.string(),
    price: v.number(),
    originalPrice: v.optional(v.number()),
    brand: v.string(),
    images: v.array(v.string()),
    sizes: v.array(v.string()),
    colors: v.array(v.string()),
    tags: v.array(v.string()),
    inStock: v.boolean(),
    stockCount: v.number(),
    rating: v.number(),
    reviewCount: v.number(),
    shippingLocations: v.array(v.string()),
    occasion: v.optional(v.string()),
    style: v.optional(v.string()),
    material: v.optional(v.string()),
    gender: v.string(),
    ageGroup: v.optional(v.string()),
  })
    .index("by_category", ["category"])
    .index("by_price", ["price"])
    .index("by_brand", ["brand"])
    .index("by_rating", ["rating"])
    .searchIndex("search_products", {
      searchField: "name",
      filterFields: ["category", "brand", "inStock"]
    }),

  // User conversations and chat history
  conversations: defineTable({
    userId: v.id("users"),
    messages: v.array(v.object({
      role: v.union(v.literal("user"), v.literal("assistant")),
      content: v.string(),
      timestamp: v.number(),
      productRecommendations: v.optional(v.array(v.id("products"))),
    })),
    isActive: v.boolean(),
    lastActivity: v.number(),
  }).index("by_user", ["userId"]),

  // User preferences and shopping profile
  userProfiles: defineTable({
    userId: v.id("users"),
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
    purchaseHistory: v.array(v.object({
      productId: v.id("products"),
      purchaseDate: v.number(),
      rating: v.optional(v.number()),
      review: v.optional(v.string()),
    })),
    searchHistory: v.array(v.object({
      query: v.string(),
      timestamp: v.number(),
      resultCount: v.number(),
    })),
  }).index("by_user", ["userId"]),

  // Product reviews
  reviews: defineTable({
    productId: v.id("products"),
    userId: v.id("users"),
    rating: v.number(),
    review: v.string(),
    sentiment: v.string(), // positive, negative, neutral
    helpfulVotes: v.number(),
    verified: v.boolean(),
  })
    .index("by_product", ["productId"])
    .index("by_user", ["userId"]),

  // Shopping cart
  cart: defineTable({
    userId: v.id("users"),
    items: v.array(v.object({
      productId: v.id("products"),
      quantity: v.number(),
      selectedSize: v.optional(v.string()),
      selectedColor: v.optional(v.string()),
      addedAt: v.number(),
    })),
    totalAmount: v.number(),
    lastUpdated: v.number(),
  }).index("by_user", ["userId"]),

  // Wishlist
  wishlist: defineTable({
    userId: v.id("users"),
    productId: v.id("products"),
    addedAt: v.number(),
    priority: v.number(), // 1-5 scale
  })
    .index("by_user", ["userId"])
    .index("by_product", ["productId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
