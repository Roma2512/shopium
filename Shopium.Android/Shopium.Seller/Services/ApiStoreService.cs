using Shopium.Models;

namespace Shopium.Services;

public class ApiStoreService(ApiClient api, SessionService session) : IStoreService
{
    private const int PageSize = 100;

    public async Task<Store?> GetMineAsync()
    {
        var userId = session.CurrentUser?.Id ?? throw new ServiceException(ServiceError.SessionExpired);

        for (var offset = 0; ; offset += PageSize)
        {
            var response = await api.PostAsync("sellers", new { limit = PageSize, offset });
            if (!response.IsOk())
                throw new ServiceException(ServiceError.Server);

            var page = response.GetProperty("sellers");
            foreach (var item in page.EnumerateArray())
                if (item.GetCount("uid") == userId)
                    return new Store
                    {
                        Id = item.GetCount("id"),
                        Name = item.GetText("store_name"),
                        Status = Enum.TryParse<StoreStatus>(item.GetText("status"), true, out var status)
                            ? status
                            : StoreStatus.Pending
                    };

            if (page.GetArrayLength() < PageSize)
                return null;
        }
    }

    public Task CreateAsync(string name) => SendAsync("seller_create", name);

    public Task RenameAsync(string name) => SendAsync("seller_update", name);

    private async Task SendAsync(string mode, string name)
    {
        var response = await api.PostAsync(mode, new { store_name = name });
        if (!response.IsOk())
            throw new ServiceException(response.GetText("msg") switch
            {
                "bad_name" => ServiceError.BadStoreName,
                "pending" => ServiceError.StorePending,
                _ => ServiceError.Server
            });
    }
}
