namespace Shopium.Models;

public class Cart
{
    public List<CartItem> Items { get; set; } = [];

    public decimal Total => Items.Sum(i => i.Sum);
}