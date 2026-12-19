namespace Shopium.Models;

public class CartItem
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ProductName { get; set; } = "";
    public decimal Price { get; set; }
    public int Quantity { get; set; }
    public int Stock { get; set; }
    public bool IsActive { get; set; }

    public decimal Sum => Price * Quantity;
}