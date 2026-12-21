using System.Globalization;
using System.Text.Json;
using Shopium.Models;

namespace Shopium.Services;

public class ApiOrderService(ApiClient api, SessionService session) : IOrderService
{
    private const int PageSize = 100;

    public async Task CheckoutAsync(string address)
    {
        var response = await api.PostAsync("order_cart", new { address });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.Server);
    }

    public async Task<IReadOnlyList<Order>> GetMineAsync()
    {
        var userId = session.CurrentUser?.Id ?? throw new ServiceException(ServiceError.SessionExpired);

        var mine = new List<Order>();
        for (var offset = 0; ; offset += PageSize)
        {
            var response = await api.PostAsync("orders", new { limit = PageSize, offset });
            if (!response.IsOk())
                throw new ServiceException(ServiceError.Server);

            var page = response.GetProperty("orders");
            foreach (var item in page.EnumerateArray())
                if (item.GetProperty("uid").GetInt32() == userId)
                    mine.Add(ToOrder(item));

            if (page.GetArrayLength() < PageSize)
                break;
        }

        mine.Reverse();
        return mine;
    }

    private static Order ToOrder(JsonElement json) => new()
    {
        Id = json.GetProperty("id").GetInt32(),
        ProductName = json.GetProperty("product_title").GetString() ?? "",
        Quantity = json.GetProperty("quantity").GetInt32(),
        Price = json.GetProperty("price").GetDecimal(),
        Total = json.GetProperty("total").GetDecimal(),
        Address = json.GetProperty("address").GetString() ?? "",
        CreatedAt = ParseDate(json.GetProperty("create").GetString()),
        Status = json.GetProperty("status").GetString() switch
        {
            "sent" => OrderStatus.Sent,
            "delivered" => OrderStatus.Delivered,
            "cancelled" => OrderStatus.Cancelled,
            _ => OrderStatus.Created
        }
    };

    private static DateTime ParseDate(string? text) =>
        DateTime.TryParse(text, CultureInfo.InvariantCulture,
            DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var date)
            ? date.ToLocalTime()
            : default;
}   