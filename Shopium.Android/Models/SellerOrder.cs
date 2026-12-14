namespace Shopium.Models;

public class SellerOrder
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int StoreId { get; set; }
    public string StoreName { get; set; } = "";
    public string PickupAddress { get; set; } = "";
    public OrderStatus Status { get; set; }
    public List<OrderItem> Items { get; set; } = [];
    public decimal Total { get; set; }
}
