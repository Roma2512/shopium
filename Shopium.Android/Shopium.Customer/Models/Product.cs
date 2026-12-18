namespace Shopium.Models;

public enum ProductStatus
{
    Draft,
    Active
}

public class Product
{
    public int Id { get; set; }
    public int StoreId { get; set; }
    public string StoreName { get; set; } = "";
    public string SellerName { get; set; } = "";
    public int CategoryId { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public decimal Price { get; set; }
    public int Stock { get; set; }
    public int SoldCount { get; set; }
    public bool IsFeatured { get; set; }
    public ProductStatus Status { get; set; } = ProductStatus.Active;
}
