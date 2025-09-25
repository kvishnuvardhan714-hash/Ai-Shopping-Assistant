import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Get user's cart
export const getCart = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const cart = await ctx.db
      .query("cart")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!cart) return null;

    // Get product details for each cart item
    const cartWithProducts = await Promise.all(
      cart.items.map(async (item) => {
        const product = await ctx.db.get(item.productId);
        return {
          ...item,
          product,
        };
      })
    );

    return {
      ...cart,
      items: cartWithProducts,
    };
  },
});

// Add item to cart
export const addToCart = mutation({
  args: {
    productId: v.id("products"),
    quantity: v.number(),
    selectedSize: v.optional(v.string()),
    selectedColor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const product = await ctx.db.get(args.productId);
    if (!product) throw new Error("Product not found");

    let cart = await ctx.db
      .query("cart")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    const newItem = {
      productId: args.productId,
      quantity: args.quantity,
      selectedSize: args.selectedSize,
      selectedColor: args.selectedColor,
      addedAt: Date.now(),
    };

    if (!cart) {
      // Create new cart
      await ctx.db.insert("cart", {
        userId,
        items: [newItem],
        totalAmount: product.price * args.quantity,
        lastUpdated: Date.now(),
      });
    } else {
      // Check if item already exists in cart
      const existingItemIndex = cart.items.findIndex(
        item => 
          item.productId === args.productId &&
          item.selectedSize === args.selectedSize &&
          item.selectedColor === args.selectedColor
      );

      let updatedItems;
      if (existingItemIndex >= 0) {
        // Update quantity of existing item
        updatedItems = [...cart.items];
        updatedItems[existingItemIndex].quantity += args.quantity;
      } else {
        // Add new item
        updatedItems = [...cart.items, newItem];
      }

      // Calculate new total
      const newTotal = updatedItems.reduce((total, item) => {
        return total + (product.price * item.quantity);
      }, 0);

      await ctx.db.patch(cart._id, {
        items: updatedItems,
        totalAmount: newTotal,
        lastUpdated: Date.now(),
      });
    }
  },
});

// Remove item from cart
export const removeFromCart = mutation({
  args: {
    productId: v.id("products"),
    selectedSize: v.optional(v.string()),
    selectedColor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const cart = await ctx.db
      .query("cart")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!cart) return;

    const updatedItems = cart.items.filter(
      item => !(
        item.productId === args.productId &&
        item.selectedSize === args.selectedSize &&
        item.selectedColor === args.selectedColor
      )
    );

    // Recalculate total
    let newTotal = 0;
    for (const item of updatedItems) {
      const product = await ctx.db.get(item.productId);
      if (product) {
        newTotal += product.price * item.quantity;
      }
    }

    await ctx.db.patch(cart._id, {
      items: updatedItems,
      totalAmount: newTotal,
      lastUpdated: Date.now(),
    });
  },
});

// Update item quantity in cart
export const updateCartItemQuantity = mutation({
  args: {
    productId: v.id("products"),
    quantity: v.number(),
    selectedSize: v.optional(v.string()),
    selectedColor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const cart = await ctx.db
      .query("cart")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!cart) return;

    const updatedItems = cart.items.map(item => {
      if (
        item.productId === args.productId &&
        item.selectedSize === args.selectedSize &&
        item.selectedColor === args.selectedColor
      ) {
        return { ...item, quantity: args.quantity };
      }
      return item;
    });

    // Recalculate total
    let newTotal = 0;
    for (const item of updatedItems) {
      const product = await ctx.db.get(item.productId);
      if (product) {
        newTotal += product.price * item.quantity;
      }
    }

    await ctx.db.patch(cart._id, {
      items: updatedItems,
      totalAmount: newTotal,
      lastUpdated: Date.now(),
    });
  },
});

// Clear cart
export const clearCart = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const cart = await ctx.db
      .query("cart")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (cart) {
      await ctx.db.patch(cart._id, {
        items: [],
        totalAmount: 0,
        lastUpdated: Date.now(),
      });
    }
  },
});
