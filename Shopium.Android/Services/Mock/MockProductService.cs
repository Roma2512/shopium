using Shopium.Models;

namespace Shopium.Services.Mock;

public class MockProductService(MockDatabase db) : IProductService
{
    public async Task<PagedResult<Product>> GetProductsAsync(ProductQuery query, CancellationToken cancellationToken = default)
    {
        await Task.Delay(400, cancellationToken);

        var activeStores = db.Stores
            .Where(s => s.Status == StoreStatus.Active)
            .Select(s => s.Id)
            .ToHashSet();

        var products = db.Products.Where(p => p.Status == ProductStatus.Active && activeStores.Contains(p.StoreId));

        if (!string.IsNullOrWhiteSpace(query.Search))
            products = products.Where(p => p.Name.Contains(query.Search.Trim(), StringComparison.CurrentCultureIgnoreCase));
        if (query.OnlyFeatured)
            products = products.Where(p => p.IsFeatured);
        if (query.StoreId is { } storeId)
            products = products.Where(p => p.StoreId == storeId);
        if (query.CategoryId is { } categoryId)
            products = products.Where(p => p.CategoryId == categoryId);
        if (query.MinPrice is { } min)
            products = products.Where(p => p.Price >= min);
        if (query.MaxPrice is { } max)
            products = products.Where(p => p.Price <= max);

        products = query.Sort switch
        {
            ProductSort.PriceAscending => products.OrderBy(p => p.Price),
            ProductSort.PriceDescending => products.OrderByDescending(p => p.Price),
            ProductSort.Popularity => products.OrderByDescending(p => p.SoldCount),
            ProductSort.Newest => products.OrderByDescending(p => p.Id),
            _ => products.OrderBy(p => p.Id)
        };

        var page = products
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize + 1)
            .ToList();

        return new PagedResult<Product>(page.Take(query.PageSize).ToList(), page.Count > query.PageSize);
    }
}
