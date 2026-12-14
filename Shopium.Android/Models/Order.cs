namespace Shopium.Models;

public enum OrderStatus
{
    AwaitingPayment,
    Paid,
    Assembling,
    Ready,
    Received,
    Cancelled
}

public class Order
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public DateTime CreatedAt { get; set; }
    public OrderStatus Status { get; set; }
    public List<SellerOrder> Parts { get; set; } = [];
    public Payment? Payment { get; set; }
    public decimal Total { get; set; }
}
