import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ProductCard } from "./ProductCard";

export function ShoppingAssistant() {
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const conversation = useQuery(api.chat.getConversation, 
    loggedInUser ? { userId: loggedInUser._id } : "skip"
  );
  
  const sendMessage = useMutation(api.chat.sendMessage);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !loggedInUser || isLoading) return;

    setIsLoading(true);
    try {
      await sendMessage({
        userId: loggedInUser._id,
        message: message.trim(),
      });
      setMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const quickQuestions = [
    "Find me a traditional dress for a wedding under ₹5000",
    "Show me casual wear for men",
    "I need formal blazers for office",
    "Looking for comfortable jeans",
    "What's trending in women's fashion?",
  ];

  const handleQuickQuestion = (question: string) => {
    if (!loggedInUser || isLoading) return;
    setMessage(question);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border h-[600px] flex flex-col">
        {/* Chat Header */}
        <div className="p-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold">AI</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Shopping Assistant</h3>
              <p className="text-sm text-gray-600">
                I'm here to help you find the perfect products!
              </p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!conversation?.messages?.length ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">🛍️</div>
              <h3 className="text-lg font-semibold mb-2">Start a conversation!</h3>
              <p className="text-gray-600 mb-6">
                Ask me anything about products, styles, or shopping preferences.
              </p>
              
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">Try these questions:</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {quickQuestions.map((question, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickQuestion(question)}
                      className="px-3 py-2 bg-blue-50 text-blue-700 rounded-full text-sm hover:bg-blue-100 transition-colors"
                      disabled={isLoading}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            conversation.messages.map((msg, index) => (
              <div key={index}>
                <div
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-lg ${
                      msg.role === "user"
                        ? "bg-blue-500 text-white"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                
                {/* Product Recommendations */}
                {msg.productRecommendations && msg.productRecommendations.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Recommended products:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {msg.productRecommendations.map((productId) => (
                        <ProductRecommendation key={productId} productId={productId} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                  <span className="text-sm text-gray-600">AI is thinking...</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="p-4 border-t">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask me about products, styles, or anything shopping-related..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!message.trim() || isLoading}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function ProductRecommendation({ productId }: { productId: string }) {
  const product = useQuery(api.products.getProduct, { productId: productId as any });
  
  if (!product) {
    return (
      <div className="bg-gray-50 p-3 rounded-lg animate-pulse">
        <div className="h-4 bg-gray-200 rounded mb-2"></div>
        <div className="h-3 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className="bg-white border rounded-lg p-3 hover:shadow-md transition-shadow">
      <div className="flex gap-3">
        <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
          <span className="text-2xl">👕</span>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-sm truncate">{product.name}</h4>
          <p className="text-xs text-gray-600 line-clamp-2">{product.description}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="font-semibold text-green-600">₹{product.price}</span>
            <div className="flex items-center gap-1">
              <span className="text-yellow-400">⭐</span>
              <span className="text-xs">{product.rating}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
