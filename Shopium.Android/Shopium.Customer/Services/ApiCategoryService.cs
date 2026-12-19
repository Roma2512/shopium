using Shopium.Models;

namespace Shopium.Services;

public class ApiCategoryService(ApiClient api) : ICategoryService
{
    public async Task<IReadOnlyList<Category>> GetCategoriesAsync()
    {
        var response = await api.PostAsync("categories", new { limit = 100 });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.Server);

        return response.GetProperty("categories").EnumerateArray()
            .Select(c => new Category
            {
                Id = c.GetProperty("id").GetInt32(),
                Name = c.GetProperty("name").GetString() ?? ""
            })
            .ToList();
    }
}