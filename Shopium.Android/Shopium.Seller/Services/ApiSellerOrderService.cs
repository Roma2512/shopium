using System.Text.Json;
using Shopium.Models;

namespace Shopium.Services;

public class ApiSellerOrderService(ApiClient api) : ISellerOrderService
{
    private const int PageSize = 100;

    public async Task<IReadOnlyList<Order>> GetAllAsync(int storeId)
    {
        var orders = new List<Order>();
        for (var offset = 0; ; offset += PageSize)
        {
            var response = await api.PostAsync("orders", new { sid = storeId, limit = PageSize, offset });
            if (!response.IsOk())
                throw new ServiceException(ServiceError.Server);

            var page = response.GetProperty("orders");
            orders.AddRange(page.EnumerateArray().Select(ToOrder));

            if (page.GetArrayLength() < PageSize)
                break;
        }

        return orders.OrderByDescending(o => o.Id).ToList();
    }

    public async Task SetStatusAsync(int orderId, OrderStatus status)
    {
        var action = status switch
        {
            OrderStatus.Sent => "send",
            OrderStatus.Delivered => "deliver",
            OrderStatus.Cancelled => "cancel",
            _ => throw new ArgumentOutOfRangeException(nameof(status))
        };

        var response = await api.PostAsync("seller_order", new { oid = orderId, action });
        if (!response.IsOk())
            throw new ServiceException(response.GetText("msg") == "not_found"
                ? ServiceError.NotFound
                : ServiceError.Server);
    }

    private static Order ToOrder(JsonElement json) => new()
    {
        Id = json.GetCount("id"),
        ProductName = json.TryGetProperty("product", out var product) ? product.GetText("title") : "",
        Total = json.GetMoney("price"),
        Address = json.GetText("address"),
        Buyer = json.TryGetProperty("user", out var user) && user.ValueKind == JsonValueKind.Object
            ? user.GetText("username")
            : "",
        CreatedAt = json.GetDate("create"),
        Status = Enum.TryParse<OrderStatus>(json.GetText("status"), true, out var status)
            ? status
            : OrderStatus.Created
    };
}