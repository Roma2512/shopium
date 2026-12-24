using System.Text.Json;
using Shopium.Models;

namespace Shopium.Services;

public class ApiSellerProductService(ApiClient api) : ISellerProductService
{
    private const int PageSize = 100;

    public async Task<IReadOnlyList<Product>> GetAllAsync(int storeId)
    {
        var products = new List<Product>();
        for (var offset = 0; ; offset += PageSize)
        {
            var response = await api.PostAsync("products", new { sid = storeId, limit = PageSize, offset });
            if (!response.IsOk())
                throw new ServiceException(ServiceError.Server);

            var page = response.GetProperty("products");
            products.AddRange(page.EnumerateArray().Select(ToProduct));

            if (page.GetArrayLength() < PageSize)
                break;
        }

        return products.OrderByDescending(p => p.Id).ToList();
    }

    public Task SaveAsync(Product product) => SendAsync("seller_save", new
    {
        pid = product.Id == 0 ? (int?)null : product.Id,
        title = product.Name,
        description = product.Description,
        price = product.Price,
        stock = product.Stock
    });

    public Task SubmitAsync(int productId) => SendAsync("seller_submit", new { pid = productId });

    public Task ArchiveAsync(int productId) => SendAsync("seller_archive", new { pid = productId });

    public Task UnarchiveAsync(int productId) => SendAsync("seller_unarchive", new { pid = productId });

    private async Task SendAsync(string mode, object fields)
    {
        var response = await api.PostAsync(mode, fields);
        if (!response.IsOk())
            throw new ServiceException(response.GetText("msg") switch
            {
                "invalid_price" => ServiceError.BadPrice,
                "invalid_stock" => ServiceError.BadStock,
                "pending" => ServiceError.StorePending,
                "not_found" => ServiceError.NotFound,
                _ => ServiceError.Server
            });
    }

    private static Product ToProduct(JsonElement json) => new()
    {
        Id = json.GetCount("id"),
        StoreId = json.GetCount("seller_id"),
        Name = json.GetText("title"),
        Description = json.GetText("description"),
        Price = json.GetMoney("price"),
        Stock = json.GetCount("stock"),
        Status = Enum.TryParse<ProductStatus>(json.GetText("status"), true, out var status)
            ? status
            : ProductStatus.Draft
    };
}