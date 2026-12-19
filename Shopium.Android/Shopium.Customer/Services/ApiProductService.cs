using System.Text.Json;
using Shopium.Models;

namespace Shopium.Services;

public class ApiProductService(ApiClient api) : IProductService
{
    private const int ServerLimit = 100;

    private Dictionary<int, string>? _stores;
    private DateTime _storesLoadedAt;

    public async Task<PagedResult<Product>> GetProductsAsync(ProductQuery query, CancellationToken cancellationToken = default)
    {
        var stores = await GetStoresAsync();
        var needsLocalWork = query.MinPrice is not null || query.MaxPrice is not null || query.Sort != ProductSort.Default;

        var page = needsLocalWork
            ? await LoadLocallyAsync(query, stores)
            : await FetchAsync(query, stores, query.PageSize + 1, (query.Page - 1) * query.PageSize);

        return new PagedResult<Product>(page.Take(query.PageSize).ToList(), page.Count > query.PageSize);
    }

    public async Task<Product?> GetAsync(int id)
    {
        var stores = await GetStoresAsync();
        var found = await FetchAsync(new ProductQuery { Search = $"#{id}" }, stores, 1, 0);
        return found.FirstOrDefault();
    }

    private async Task<List<Product>> LoadLocallyAsync(ProductQuery query, Dictionary<int, string> stores)
    {
        var all = new List<Product>();
        for (var offset = 0; ; offset += ServerLimit)
        {
            var batch = await FetchAsync(query, stores, ServerLimit, offset);
            all.AddRange(batch);
            if (batch.Count < ServerLimit)
                break;
        }

        var filtered = all.Where(p =>
            (query.MinPrice is null || p.Price >= query.MinPrice) &&
            (query.MaxPrice is null || p.Price <= query.MaxPrice));

        IEnumerable<Product> sorted = query.Sort switch
        {
            ProductSort.PriceAscending => filtered.OrderBy(p => p.Price),
            ProductSort.PriceDescending => filtered.OrderByDescending(p => p.Price),
            ProductSort.Newest => filtered.OrderByDescending(p => p.Id),
            _ => filtered
        };

        return sorted.Skip((query.Page - 1) * query.PageSize).Take(query.PageSize + 1).ToList();
    }

    private async Task<List<Product>> FetchAsync(ProductQuery query, Dictionary<int, string> stores, int limit, int offset)
    {
        var response = await api.PostAsync("products", new
        {
            prompt = query.Search.Trim(),
            status = "active",
            category = query.CategoryId,
            limit,
            offset
        });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.Server);

        return response.GetProperty("products").EnumerateArray()
            .Select(p => ToProduct(p, stores))
            .ToList();
    }

    private async Task<Dictionary<int, string>> GetStoresAsync()
    {
        if (_stores is not null && DateTime.UtcNow - _storesLoadedAt < TimeSpan.FromMinutes(5))
            return _stores;

        var stores = new Dictionary<int, string>();
        for (var offset = 0; ; offset += ServerLimit)
        {
            var response = await api.PostAsync("sellers", new { status = "active", limit = ServerLimit, offset });
            if (!response.IsOk())
                throw new ServiceException(ServiceError.Server);

            var sellers = response.GetProperty("sellers");
            foreach (var seller in sellers.EnumerateArray())
                stores[seller.GetProperty("id").GetInt32()] = seller.GetProperty("store_name").GetString() ?? "";

            if (sellers.GetArrayLength() < ServerLimit)
                break;
        }

        _storesLoadedAt = DateTime.UtcNow;
        return _stores = stores;
    }

    private static Product ToProduct(JsonElement json, Dictionary<int, string> stores)
    {
        var storeId = json.GetProperty("seller_id").GetInt32();
        return new Product
        {
            Id = json.GetProperty("id").GetInt32(),
            StoreId = storeId,
            StoreName = stores.GetValueOrDefault(storeId, ""),
            CategoryId = json.GetProperty("category_id") is { ValueKind: JsonValueKind.Number } category
                ? category.GetInt32()
                : 0,
            Name = json.GetProperty("title").GetString() ?? "",
            Description = json.GetProperty("description").GetString() ?? "",
            Price = json.GetProperty("price").GetDecimal(),
            Stock = json.GetProperty("stock").GetInt32()
        };
    }
}