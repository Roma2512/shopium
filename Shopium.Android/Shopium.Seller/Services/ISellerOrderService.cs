using Shopium.Models;

namespace Shopium.Services;

public interface ISellerOrderService
{
    Task<IReadOnlyList<Order>> GetAllAsync(int storeId);
    Task SetStatusAsync(int orderId, OrderStatus status);
}