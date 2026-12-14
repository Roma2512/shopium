using Shopium.Models;

namespace Shopium.Services.Mock;

public class MockCategoryService(MockDatabase db) : ICategoryService
{
    public async Task<IReadOnlyList<Category>> GetCategoriesAsync()
    {
        await Task.Delay(200);
        return db.Categories.ToList();
    }
}
