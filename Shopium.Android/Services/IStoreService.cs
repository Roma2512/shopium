using Shopium.Models;

namespace Shopium.Services;

public interface IStoreService
{
    Task<Store> GetBySellerAsync(int sellerId);
}
