namespace Shopium.Models;

public enum StoreStatus
{
    Pending,
    Active,
    Archived,
    Blocked
}

public class Store
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public StoreStatus Status { get; set; }
}