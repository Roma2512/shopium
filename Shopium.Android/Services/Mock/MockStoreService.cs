using Shopium.Models;

namespace Shopium.Services.Mock;

public class MockStoreService(MockDatabase db) : IStoreService
{
    public async Task<Store> GetAsync(int storeId)
    {
        await Task.Delay(200);
        return db.Stores.FirstOrDefault(s => s.Id == storeId)
            ?? throw new ServiceException(ServiceError.NotFound);
    }

    public async Task<Store> GetBySellerAsync(int sellerId)
    {
        await Task.Delay(200);
        return db.Stores.FirstOrDefault(s => s.SellerId == sellerId)
            ?? throw new ServiceException(ServiceError.NotFound);
    }
}
