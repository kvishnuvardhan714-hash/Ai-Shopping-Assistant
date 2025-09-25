import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function ShoppingCart() {
  const cart = useQuery(api.cart.getCart);
  const removeFromCart = useMutation(api.cart.removeFromCart);
  const updateQuantity = useMutation(api.cart.updateCartItemQuantity);
  const clearCart = useMutation(api.cart.clearCart);

  const handleRemoveItem = async (productId: string, selectedSize?: string, selectedColor?: string) => {
    try {
      await removeFromCart({
        productId: productId as any,
        selectedSize,
        selectedColor,
      });
      toast.success("Item removed from cart");
    } catch (error) {
      console.error("Error removing item:", error);
      toast.error("Failed to remove item");
    }
  };

  const handleUpdateQuantity = async (
    productId: string,
    quantity: number,
    selectedSize?: string,
    selectedColor?: string
  ) => {
    if (quantity < 1) return;
    
    try {
      await updateQuantity({
        productId: productId as any,
        quantity,
        selectedSize,
        selectedColor,
      });
    } catch (error) {
      console.error("Error updating quantity:", error);
      toast.error("Failed to update quantity");
    }
  };

  const handleClearCart = async () => {
    try {
      await clearCart();
      toast.success("Cart cleared");
    } catch (error) {
      console.error("Error clearing cart:", error);
      toast.error("Failed to clear cart");
    }
  };

  if (cart === undefined) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">🛒</div>
        <h3 className="text-lg font-semibold mb-2">Your cart is empty</h3>
        <p className="text-gray-600">
          Start shopping to add items to your cart
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold">Shopping Cart</h2>
            <button
              onClick={handleClearCart}
              className="text-red-600 hover:text-red-700 text-sm font-medium"
            >
              Clear Cart
            </button>
          </div>
          <p className="text-gray-600">
            {cart.items.length} item{cart.items.length !== 1 ? 's' : ''} in your cart
          </p>
        </div>

        <div className="divide-y">
          {cart.items.map((item, index) => (
            <div key={index} className="p-6">
              <div className="flex gap-4">
                {/* Product Image Placeholder */}
                <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">👕</span>
                </div>

                {/* Product Details */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 mb-1">
                    {item.product?.name || "Product"}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    {item.product?.brand}
                  </p>
                  
                  {/* Size and Color */}
                  <div className="flex gap-4 text-sm text-gray-600 mb-2">
                    {item.selectedSize && (
                      <span>Size: {item.selectedSize}</span>
                    )}
                    {item.selectedColor && (
                      <span>Color: {item.selectedColor}</span>
                    )}
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border rounded-lg">
                      <button
                        onClick={() => handleUpdateQuantity(
                          item.productId,
                          item.quantity - 1,
                          item.selectedSize,
                          item.selectedColor
                        )}
                        className="px-3 py-1 hover:bg-gray-100 transition-colors"
                        disabled={item.quantity <= 1}
                      >
                        -
                      </button>
                      <span className="px-3 py-1 border-x">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => handleUpdateQuantity(
                          item.productId,
                          item.quantity + 1,
                          item.selectedSize,
                          item.selectedColor
                        )}
                        className="px-3 py-1 hover:bg-gray-100 transition-colors"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => handleRemoveItem(
                        item.productId,
                        item.selectedSize,
                        item.selectedColor
                      )}
                      className="text-red-600 hover:text-red-700 text-sm font-medium"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {/* Price */}
                <div className="text-right">
                  <div className="font-semibold text-lg">
                    ₹{((item.product?.price || 0) * item.quantity).toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">
                    ₹{item.product?.price || 0} each
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Cart Summary */}
        <div className="p-6 border-t bg-gray-50">
          <div className="flex justify-between items-center mb-4">
            <span className="text-lg font-semibold">Total:</span>
            <span className="text-2xl font-bold text-green-600">
              ₹{cart.totalAmount.toLocaleString()}
            </span>
          </div>
          
          <div className="space-y-3">
            <button className="w-full py-3 px-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium">
              Proceed to Checkout
            </button>
            <p className="text-xs text-gray-600 text-center">
              * This is a demo app. Checkout functionality is not implemented.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
