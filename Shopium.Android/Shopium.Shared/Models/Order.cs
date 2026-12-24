namespace Shopium.Models;

public enum OrderStatus
{
    Created,
    Sent,
    Delivered,
    Cancelled
}

public class Order
{
    public int Id { get; set; }
    public string ProductName { get; set; } = "";
    public int Quantity { get; set; }
    public decimal Price { get; set; }
    public decimal Total { get; set; }
    public string Address { get; set; } = "";
    public string Buyer { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public OrderStatus Status { get; set; }

    public bool CanSend => Status == OrderStatus.Created;
    public bool CanDeliver => Status == OrderStatus.Sent;
    public bool CanCancel => Status is OrderStatus.Created or OrderStatus.Sent;
}