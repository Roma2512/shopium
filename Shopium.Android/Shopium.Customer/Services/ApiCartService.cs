using Shopium.Models;

namespace Shopium.Services;

public class ApiCartService(ApiClient api) : ICartService
{
    public async Task<Cart> GetAsync()
    {
        var response = await api.PostAsync("cart");
        if (!response.IsOk())
            throw new ServiceException(ServiceError.SessionExpired);

        var cart = new Cart();
        foreach (var item in response.GetProperty("cart").EnumerateArray())
        {
            var product = item.GetProperty("product");
            cart.Items.Add(new CartItem
            {
                Id = item.GetProperty("cid").GetInt32(),
                ProductId = product.GetProperty("id").GetInt32(),
                ProductName = product.GetProperty("title").GetString() ?? "",
                Price = product.GetProperty("price").GetDecimal(),
                Quantity = item.GetProperty("quantity").GetInt32(),
                Stock = product.GetProperty("stock").GetInt32(),
                IsActive = product.GetProperty("status").GetString() == "active"
            });
        }

        return cart;
    }

    public async Task AddAsync(int productId, int quantity = 1)
    {
        var response = await api.PostAsync("add_cart", new { pid = productId, quantity });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.NotFound);
    }

    public async Task SetQuantityAsync(int cartItemId, int quantity)
    {
        var response = await api.PostAsync("set_quantity", new { cid = cartItemId, quantity });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.Server);
    }
}