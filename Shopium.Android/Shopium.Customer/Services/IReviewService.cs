using Shopium.Models;

namespace Shopium.Services;

public interface IReviewService
{
    Task<IReadOnlyList<Review>> GetAsync(int productId);
    Task AddAsync(int productId, int rating, string comment);
    Task UpdateAsync(int reviewId, int rating, string comment);
    Task DeleteAsync(int reviewId);
}