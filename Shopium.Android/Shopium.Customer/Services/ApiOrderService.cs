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
                if (item.GetCount("uid") == userId)
                    mine.Add(ToOrder(item));

            if (page.GetArrayLength() < PageSize)
                break;
        }

        mine.Reverse();
        return mine;
    }

    private static Order ToOrder(JsonElement json)
    {
        var quantity = Math.Max(json.GetCount("quantity"), 1);
        var price = json.GetMoney("price");
        var total = json.GetMoney("total");

        return new Order
        {
            Id = json.GetCount("id"),
            ProductName = json.TryGetProperty("product", out var product)
        ? product.GetText("title")
        : json.GetText("product_title"),
            Quantity = quantity,
            Price = price,
            Total = total > 0 ? total : price * quantity,
            Address = json.GetText("address"),
            CreatedAt = ParseDate(json.GetText("create")),
            Status = json.GetText("status") switch
            {
                "sent" => OrderStatus.Sent,
                "delivered" => OrderStatus.Delivered,
                "cancelled" => OrderStatus.Cancelled,
                _ => OrderStatus.Created
            }
        };
    }

    private static DateTime ParseDate(string text) =>
    DateTime.TryParse(text, CultureInfo.InvariantCulture,
    DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var date)
    ? date.ToLocalTime()
    : default;
}