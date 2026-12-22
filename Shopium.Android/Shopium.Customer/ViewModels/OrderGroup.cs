using Shopium.Models;

namespace Shopium.ViewModels;

public class OrderGroup : List<Order>
{
    private static readonly TimeSpan SamePurchaseWindow = TimeSpan.FromSeconds(10);

    public OrderGroup(string title, IEnumerable<Order> orders) : base(orders)
    {
        Title = title;
        Total = this.Sum(o => o.Total);
    }

    public string Title { get; }
    public decimal Total { get; }

    public static IReadOnlyList<OrderGroup> Build(IEnumerable<Order> orders, string titleFormat)
    {
        var batches = new List<List<Order>>();
        foreach (var order in orders.OrderByDescending(o => o.CreatedAt))
        {
            if (batches.Count > 0 && IsSamePurchase(batches[^1][^1], order))
                batches[^1].Add(order);
            else
                batches.Add([order]);
        }

        return batches.Select(b => new OrderGroup(string.Format(titleFormat, b[0].CreatedAt), b)).ToList();
    }

    private static bool IsSamePurchase(Order previous, Order next) =>
        previous.Address == next.Address && previous.CreatedAt - next.CreatedAt <= SamePurchaseWindow;
}