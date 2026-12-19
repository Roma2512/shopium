using Shopium.Models;

namespace Shopium.Services;

public interface ICartService
{
    Task<Cart> GetAsync();
    Task AddAsync(int productId, int quantity = 1);
    Task SetQuantityAsync(int cartItemId, int quantity);
}