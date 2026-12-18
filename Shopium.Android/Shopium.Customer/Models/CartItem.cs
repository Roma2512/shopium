namespace Shopium.Models;

public class CartItem
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = "";
    public string StoreName { get; set; } = "";
    public string SellerName { get; set; } = "";
    public decimal Price { get; set; }
    public int Quantity { get; set; }
}
