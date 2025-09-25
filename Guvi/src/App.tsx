import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { ShoppingAssistant } from "./components/ShoppingAssistant";
import { ProductCatalog } from "./components/ProductCatalog";
import { UserProfile } from "./components/UserProfile";
import { ShoppingCart } from "./components/ShoppingCart";
import { useState } from "react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"chat" | "products" | "profile" | "cart">("chat");

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-primary">🛍️ Smart Shopping Assistant</h2>
          <div className="flex items-center gap-4">
            <Authenticated>
              <nav className="flex gap-2">
                <button
                  onClick={() => setActiveTab("chat")}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "chat"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  💬 Chat
                </button>
                <button
                  onClick={() => setActiveTab("products")}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "products"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  🛍️ Products
                </button>
                <button
                  onClick={() => setActiveTab("cart")}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "cart"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  🛒 Cart
                </button>
                <button
                  onClick={() => setActiveTab("profile")}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "profile"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  👤 Profile
                </button>
              </nav>
            </Authenticated>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Content activeTab={activeTab} />
      </main>
      <Toaster />
    </div>
  );
}

function Content({ activeTab }: { activeTab: string }) {
  const loggedInUser = useQuery(api.auth.loggedInUser);

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4">
      <Unauthenticated>
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-primary mb-4">
              🛍️ Intelligent Shopping Assistant
            </h1>
            <p className="text-xl text-secondary mb-8">
              Your personal AI shopping companion that understands your style, budget, and preferences
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 text-left">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="text-2xl mb-2">🤖</div>
                <h3 className="font-semibold mb-2">AI-Powered Recommendations</h3>
                <p className="text-sm text-gray-600">
                  Get personalized product suggestions based on your preferences and shopping history
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="text-2xl mb-2">💰</div>
                <h3 className="font-semibold mb-2">Budget Optimization</h3>
                <p className="text-sm text-gray-600">
                  Find the best deals within your budget with smart price comparisons
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="text-2xl mb-2">🎯</div>
                <h3 className="font-semibold mb-2">Style Profiling</h3>
                <p className="text-sm text-gray-600">
                  Discover products that match your unique style and occasion needs
                </p>
              </div>
            </div>
          </div>
          <SignInForm />
        </div>
      </Unauthenticated>

      <Authenticated>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-primary mb-2">
            Welcome back, {loggedInUser?.email?.split("@")[0] || "friend"}! 👋
          </h1>
          <p className="text-gray-600">
            What can I help you find today?
          </p>
        </div>

        {activeTab === "chat" && <ShoppingAssistant />}
        {activeTab === "products" && <ProductCatalog />}
        {activeTab === "profile" && <UserProfile />}
        {activeTab === "cart" && <ShoppingCart />}
      </Authenticated>
    </div>
  );
}
