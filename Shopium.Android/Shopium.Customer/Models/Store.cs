namespace Shopium.Models;

public enum StoreStatus
{
    Pending,
    Active,
    Blocked
}

public class Store
{
    public int Id { get; set; }
    public int SellerId { get; set; }
    public string SellerName { get; set; } = "";
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string Address { get; set; } = "";
    public StoreStatus Status { get; set; }
}
