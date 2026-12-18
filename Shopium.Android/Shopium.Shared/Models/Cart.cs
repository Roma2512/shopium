namespace Shopium.Models;

public class Cart
{
    public List<CartItem> Items { get; set; } = [];

    // Сумму считает сервис (позже сервер), клиент её только показывает
    public decimal Total { get; set; }
}
