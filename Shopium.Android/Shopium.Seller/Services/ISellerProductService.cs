using Shopium.Models;

namespace Shopium.Services;

public interface ISellerProductService
{
    Task<IReadOnlyList<Product>> GetAllAsync(int storeId);
    Task SaveAsync(Product product);
    Task SubmitAsync(int productId);
    Task ArchiveAsync(int productId);
    Task UnarchiveAsync(int productId);
}