using Shopium.Models;

namespace Shopium.Services;

public interface IStoreService
{
    Task<Store?> GetMineAsync();
    Task CreateAsync(string name);
    Task RenameAsync(string name);
}
