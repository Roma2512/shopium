using Shopium.Models;

namespace Shopium.Services;

public interface ICategoryService
{
    Task<IReadOnlyList<Category>> GetCategoriesAsync();
}
