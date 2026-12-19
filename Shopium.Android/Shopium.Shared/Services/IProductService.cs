using Shopium.Models;

namespace Shopium.Services;

public interface IProductService
{
    Task<PagedResult<Product>> GetProductsAsync(ProductQuery query, CancellationToken cancellationToken = default);
    Task<Product?> GetAsync(int id);
}