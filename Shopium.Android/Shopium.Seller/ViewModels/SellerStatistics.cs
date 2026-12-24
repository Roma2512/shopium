using Shopium.Models;

namespace Shopium.ViewModels;

public record TopProduct(string Name, int Orders);

public record SellerStatistics(
    decimal Revenue,
    int NewOrders,
    int SentOrders,
    int DeliveredOrders,
    int CancelledOrders,
    int Products,
    int ActiveProducts,
    int PendingProducts,
    IReadOnlyList<TopProduct> Top)
{
    public static SellerStatistics Build(IReadOnlyList<Order> orders, IReadOnlyList<Product> products) => new(
        orders.Where(o => o.Status == OrderStatus.Delivered).Sum(o => o.Total),
        orders.Count(o => o.Status == OrderStatus.Created),
        orders.Count(o => o.Status == OrderStatus.Sent),
        orders.Count(o => o.Status == OrderStatus.Delivered),
        orders.Count(o => o.Status == OrderStatus.Cancelled),
        products.Count,
        products.Count(p => p.Status == ProductStatus.Active),
        products.Count(p => p.Status == ProductStatus.Pending),
        orders.Where(o => o.Status != OrderStatus.Cancelled)
            .GroupBy(o => o.ProductName)
            .Select(g => new TopProduct(g.Key, g.Count()))
            .OrderByDescending(t => t.Orders)
            .Take(5)
            .ToList());
}