import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function UserProfile() {
  const userProfile = useQuery(api.userProfile.getUserProfile);
  const updateProfile = useMutation(api.userProfile.updateUserProfile);
  const initializeProfile = useMutation(api.userProfile.initializeUserProfile);

  const [formData, setFormData] = useState({
    budgetRange: { min: 500, max: 10000 },
    preferredCategories: [] as string[],
    preferredBrands: [] as string[],
    sizes: { clothing: "", shoes: "" },
    style: [] as string[],
    occasions: [] as string[],
    colors: [] as string[],
    shippingAddress: { city: "", state: "", pincode: "" },
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setFormData({
        budgetRange: userProfile.preferences.budgetRange,
        preferredCategories: userProfile.preferences.preferredCategories,
        preferredBrands: userProfile.preferences.preferredBrands,
        sizes: {
          clothing: userProfile.preferences.sizes.clothing || "",
          shoes: userProfile.preferences.sizes.shoes || "",
        },
        style: userProfile.preferences.style,
        occasions: userProfile.preferences.occasions,
        colors: userProfile.preferences.colors,
        shippingAddress: userProfile.shippingAddress,
      });
    }
  }, [userProfile]);

  const categories = [
    "Traditional Wear",
    "Formal Wear",
    "Casual Wear",
    "Sports Wear",
    "Accessories",
  ];

  const brands = [
    "Kanchipuram Silks",
    "Manish Malhotra",
    "Fabindia",
    "Raymond",
    "Levi's",
    "Nike",
    "Adidas",
    "Zara",
    "H&M",
  ];

  const styles = [
    "Traditional",
    "Modern",
    "Casual",
    "Formal",
    "Ethnic",
    "Western",
    "Vintage",
    "Minimalist",
  ];

  const occasions = [
    "Wedding",
    "Party",
    "Office",
    "Casual",
    "Festival",
    "Date Night",
    "Travel",
    "Sports",
  ];

  const colors = [
    "Red",
    "Blue",
    "Green",
    "Yellow",
    "Pink",
    "Purple",
    "Orange",
    "Black",
    "White",
    "Grey",
    "Brown",
    "Navy",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await updateProfile({
        preferences: {
          budgetRange: formData.budgetRange,
          preferredCategories: formData.preferredCategories,
          preferredBrands: formData.preferredBrands,
          sizes: formData.sizes,
          style: formData.style,
          occasions: formData.occasions,
          colors: formData.colors,
        },
        shippingAddress: formData.shippingAddress,
      });
      toast.success("Profile updated successfully!");
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsLoading(false);
    }
  };

  const handleInitializeProfile = async () => {
    try {
      await initializeProfile();
      toast.success("Profile initialized!");
    } catch (error) {
      console.error("Error initializing profile:", error);
      toast.error("Failed to initialize profile");
    }
  };

  const handleArrayToggle = (array: string[], value: string, field: keyof typeof formData) => {
    const newArray = array.includes(value)
      ? array.filter(item => item !== value)
      : [...array, value];
    
    setFormData(prev => ({ ...prev, [field]: newArray }));
  };

  if (userProfile === undefined) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">👤</div>
        <h3 className="text-lg font-semibold mb-2">Set up your profile</h3>
        <p className="text-gray-600 mb-4">
          Create your shopping profile to get personalized recommendations
        </p>
        <button
          onClick={handleInitializeProfile}
          className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          Initialize Profile
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-semibold">Shopping Profile</h2>
          <p className="text-gray-600">
            Customize your preferences to get better recommendations
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          {/* Budget Range */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Budget Range</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Minimum Budget (₹)
                </label>
                <input
                  type="number"
                  value={formData.budgetRange.min}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    budgetRange: { ...prev.budgetRange, min: parseInt(e.target.value) || 0 }
                  }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Budget (₹)
                </label>
                <input
                  type="number"
                  value={formData.budgetRange.max}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    budgetRange: { ...prev.budgetRange, max: parseInt(e.target.value) || 0 }
                  }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Preferred Categories */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Preferred Categories</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {categories.map((category) => (
                <label key={category} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.preferredCategories.includes(category)}
                    onChange={() => handleArrayToggle(formData.preferredCategories, category, 'preferredCategories')}
                    className="mr-2"
                  />
                  <span className="text-sm">{category}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Preferred Brands */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Preferred Brands</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {brands.map((brand) => (
                <label key={brand} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.preferredBrands.includes(brand)}
                    onChange={() => handleArrayToggle(formData.preferredBrands, brand, 'preferredBrands')}
                    className="mr-2"
                  />
                  <span className="text-sm">{brand}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Sizes */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Sizes</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clothing Size
                </label>
                <select
                  value={formData.sizes.clothing || ""}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    sizes: { ...prev.sizes, clothing: e.target.value }
                  }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Size</option>
                  <option value="XS">XS</option>
                  <option value="S">S</option>
                  <option value="M">M</option>
                  <option value="L">L</option>
                  <option value="XL">XL</option>
                  <option value="XXL">XXL</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Shoe Size
                </label>
                <select
                  value={formData.sizes.shoes || ""}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    sizes: { ...prev.sizes, shoes: e.target.value }
                  }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Size</option>
                  {Array.from({ length: 10 }, (_, i) => i + 6).map(size => (
                    <option key={size} value={size.toString()}>{size}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Style Preferences */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Style Preferences</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {styles.map((style) => (
                <label key={style} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.style.includes(style)}
                    onChange={() => handleArrayToggle(formData.style, style, 'style')}
                    className="mr-2"
                  />
                  <span className="text-sm">{style}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Occasions */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Occasions</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {occasions.map((occasion) => (
                <label key={occasion} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.occasions.includes(occasion)}
                    onChange={() => handleArrayToggle(formData.occasions, occasion, 'occasions')}
                    className="mr-2"
                  />
                  <span className="text-sm">{occasion}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Color Preferences */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Color Preferences</h3>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              {colors.map((color) => (
                <label key={color} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.colors.includes(color)}
                    onChange={() => handleArrayToggle(formData.colors, color, 'colors')}
                    className="mr-2"
                  />
                  <span className="text-sm">{color}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Shipping Address */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Shipping Address</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  City
                </label>
                <input
                  type="text"
                  value={formData.shippingAddress.city}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    shippingAddress: { ...prev.shippingAddress, city: e.target.value }
                  }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State
                </label>
                <input
                  type="text"
                  value={formData.shippingAddress.state}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    shippingAddress: { ...prev.shippingAddress, state: e.target.value }
                  }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pincode
                </label>
                <input
                  type="text"
                  value={formData.shippingAddress.pincode}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    shippingAddress: { ...prev.shippingAddress, pincode: e.target.value }
                  }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-6 border-t">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {isLoading ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
