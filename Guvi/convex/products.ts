import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get all products with filtering and sorting
export const getProducts = query({
  args: {
    category: v.optional(v.string()),
    minPrice: v.optional(v.number()),
    maxPrice: v.optional(v.number()),
    brand: v.optional(v.string()),
    inStock: v.optional(v.boolean()),
    sortBy: v.optional(v.string()), // price_asc, price_desc, rating, name
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let products = await ctx.db.query("products").collect();

    // Apply filters
    if (args.category) {
      products = products.filter(p => p.category === args.category);
    }



    // Apply additional filters
    if (args.minPrice !== undefined || args.maxPrice !== undefined) {
      products = products.filter(p => {
        if (args.minPrice !== undefined && p.price < args.minPrice) return false;
        if (args.maxPrice !== undefined && p.price > args.maxPrice) return false;
        return true;
      });
    }

    if (args.brand) {
      products = products.filter(p => p.brand === args.brand);
    }

    if (args.inStock !== undefined) {
      products = products.filter(p => p.inStock === args.inStock);
    }

    // Apply sorting
    if (args.sortBy) {
      switch (args.sortBy) {
        case "price_asc":
          products.sort((a, b) => a.price - b.price);
          break;
        case "price_desc":
          products.sort((a, b) => b.price - a.price);
          break;
        case "rating":
          products.sort((a, b) => b.rating - a.rating);
          break;
        case "name":
          products.sort((a, b) => a.name.localeCompare(b.name));
          break;
      }
    }

    // Apply limit
    if (args.limit) {
      products = products.slice(0, args.limit);
    }

    return products;
  },
});

// Search products
export const searchProducts = query({
  args: {
    searchTerm: v.string(),
    category: v.optional(v.string()),
    maxPrice: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const searchResults = await ctx.db
      .query("products")
      .withSearchIndex("search_products", (q) => {
        let search = q.search("name", args.searchTerm);
        if (args.category) {
          search = search.eq("category", args.category);
        }
        return search.eq("inStock", true);
      })
      .take(args.limit || 20);

    // Apply price filter if specified
    if (args.maxPrice !== undefined) {
      return searchResults.filter(p => p.price <= args.maxPrice!);
    }

    return searchResults;
  },
});

// Get product by ID
export const getProduct = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.productId);
  },
});

// Get product recommendations based on user preferences
export const getRecommendations = query({
  args: {
    userId: v.id("users"),
    category: v.optional(v.string()),
    occasion: v.optional(v.string()),
    maxPrice: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Get user profile
    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    let products = await ctx.db.query("products").collect();

    // Filter by stock
    products = products.filter(p => p.inStock);

    // Apply category filter
    if (args.category) {
      products = products.filter(p => p.category === args.category);
    }

    // Apply occasion filter
    if (args.occasion) {
      products = products.filter(p => p.occasion === args.occasion);
    }

    // Apply price filter
    const maxPrice = args.maxPrice || userProfile?.preferences.budgetRange.max || 100000;
    products = products.filter(p => p.price <= maxPrice);

    // Score products based on user preferences
    if (userProfile) {
      products = products.map(product => {
        let score = 0;

        // Brand preference
        if (userProfile.preferences.preferredBrands.includes(product.brand)) {
          score += 3;
        }

        // Category preference
        if (userProfile.preferences.preferredCategories.includes(product.category)) {
          score += 2;
        }

        // Style preference
        if (product.style && userProfile.preferences.style.includes(product.style)) {
          score += 2;
        }

        // Rating boost
        score += product.rating;

        // Price preference (closer to user's budget range gets higher score)
        const userBudgetMid = (userProfile.preferences.budgetRange.min + userProfile.preferences.budgetRange.max) / 2;
        const priceDiff = Math.abs(product.price - userBudgetMid);
        const maxPriceDiff = userProfile.preferences.budgetRange.max - userProfile.preferences.budgetRange.min;
        score += (1 - (priceDiff / maxPriceDiff)) * 2;

        return { ...product, score };
      });

      // Sort by score
      products.sort((a, b) => (b as any).score - (a as any).score);
    } else {
      // Default sorting by rating if no user profile
      products.sort((a, b) => b.rating - a.rating);
    }

    return products.slice(0, args.limit || 10);
  },
});

// Initialize sample products
export const initializeSampleProducts = mutation({
  args: {},
  handler: async (ctx) => {
    const sampleProducts = [
      {
        name: "Elegant Silk Saree - Royal Blue",
        description: "Beautiful handwoven silk saree perfect for weddings and special occasions. Features intricate gold border work.",
        category: "Traditional Wear",
        subcategory: "Sarees",
        price: 4500,
        originalPrice: 6000,
        brand: "Kanchipuram Silks",
        images: ["https://example.com/saree1.jpg"],
        sizes: ["Free Size"],
        colors: ["Royal Blue", "Gold"],
        tags: ["wedding", "silk", "traditional", "handwoven"],
        inStock: true,
        stockCount: 15,
        rating: 4.7,
        reviewCount: 89,
        shippingLocations: ["Mumbai", "Delhi", "Pune", "Bangalore", "Chennai"],
        occasion: "Wedding",
        style: "Traditional",
        material: "Silk",
        gender: "Women",
        ageGroup: "Adult",
      },
      {
        name: "Designer Lehenga Choli Set",
        description: "Stunning designer lehenga with heavy embroidery work. Perfect for weddings and festivals.",
        category: "Traditional Wear",
        subcategory: "Lehengas",
        price: 8500,
        originalPrice: 12000,
        brand: "Manish Malhotra",
        images: ["https://example.com/lehenga1.jpg"],
        sizes: ["S", "M", "L", "XL"],
        colors: ["Pink", "Gold", "Red"],
        tags: ["wedding", "designer", "embroidery", "festival"],
        inStock: true,
        stockCount: 8,
        rating: 4.9,
        reviewCount: 156,
        shippingLocations: ["Mumbai", "Delhi", "Pune", "Bangalore", "Chennai", "Hyderabad"],
        occasion: "Wedding",
        style: "Designer",
        material: "Georgette",
        gender: "Women",
        ageGroup: "Adult",
      },
      {
        name: "Cotton Kurta Set - White",
        description: "Comfortable cotton kurta with matching pajama. Perfect for casual and festive occasions.",
        category: "Traditional Wear",
        subcategory: "Kurtas",
        price: 1200,
        brand: "Fabindia",
        images: ["https://example.com/kurta1.jpg"],
        sizes: ["S", "M", "L", "XL", "XXL"],
        colors: ["White", "Cream", "Light Blue"],
        tags: ["cotton", "comfortable", "casual", "festive"],
        inStock: true,
        stockCount: 25,
        rating: 4.3,
        reviewCount: 234,
        shippingLocations: ["All India"],
        occasion: "Casual",
        style: "Traditional",
        material: "Cotton",
        gender: "Men",
        ageGroup: "Adult",
      },
      {
        name: "Formal Blazer - Navy Blue",
        description: "Premium quality formal blazer perfect for office and business meetings.",
        category: "Formal Wear",
        subcategory: "Blazers",
        price: 3500,
        originalPrice: 4500,
        brand: "Raymond",
        images: ["https://example.com/blazer1.jpg"],
        sizes: ["38", "40", "42", "44", "46"],
        colors: ["Navy Blue", "Black", "Charcoal"],
        tags: ["formal", "office", "business", "premium"],
        inStock: true,
        stockCount: 12,
        rating: 4.5,
        reviewCount: 78,
        shippingLocations: ["Mumbai", "Delhi", "Pune", "Bangalore", "Chennai"],
        occasion: "Formal",
        style: "Business",
        material: "Wool Blend",
        gender: "Men",
        ageGroup: "Adult",
      },
      {
        name: "Casual Denim Jeans",
        description: "Comfortable slim-fit denim jeans perfect for everyday wear.",
        category: "Casual Wear",
        subcategory: "Jeans",
        price: 1800,
        originalPrice: 2500,
        brand: "Levi's",
        images: ["https://example.com/jeans1.jpg"],
        sizes: ["28", "30", "32", "34", "36", "38"],
        colors: ["Blue", "Black", "Grey"],
        tags: ["denim", "casual", "comfortable", "everyday"],
        inStock: true,
        stockCount: 30,
        rating: 4.4,
        reviewCount: 445,
        shippingLocations: ["All India"],
        occasion: "Casual",
        style: "Modern",
        material: "Denim",
        gender: "Unisex",
        ageGroup: "Adult",
      },
    ];

    for (const product of sampleProducts) {
      await ctx.db.insert("products", product);
    }

    return { message: "Sample products initialized successfully" };
  },
});
