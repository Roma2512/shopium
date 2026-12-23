using System.Text.Json;
using Shopium.Models;

namespace Shopium.Services;

public class ApiReviewService(ApiClient api) : IReviewService
{
    public async Task<IReadOnlyList<Review>> GetAsync(int productId)
    {
        var response = await api.PostAsync("reviews", new { pid = productId, limit = 100 });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.Server);

        return response.GetProperty("reviews").EnumerateArray()
            .Select(ToReview)
            .OrderByDescending(r => r.CreatedAt)
            .ToList();
    }

    public Task AddAsync(int productId, int rating, string comment) =>
        SendAsync("send_review", new { pid = productId, rating, text = comment });

    public Task UpdateAsync(int reviewId, int rating, string comment) =>
        SendAsync("update_my_review", new { rid = reviewId, rating, comment });

    public Task DeleteAsync(int reviewId) =>
        SendAsync("delete_my_review", new { rid = reviewId });

    private async Task SendAsync(string mode, object fields)
    {
        var response = await api.PostAsync(mode, fields);
        if (response.IsOk())
            return;

        throw new ServiceException(response.GetText("msg") switch
        {
            "dup_review" => ServiceError.ReviewDuplicate,
            "no_delivery" => ServiceError.ReviewNotDelivered,
            "no_auth" => ServiceError.SessionExpired,
            "not_found" => ServiceError.NotFound,
            _ => ServiceError.Server
        });
    }

    private static Review ToReview(JsonElement json) => new()
    {
        Id = json.GetCount("id"),
        UserId = json.GetCount("uid"),
        Username = json.TryGetProperty("user", out var user) && user.ValueKind == JsonValueKind.Object
            ? user.GetText("username")
            : "",
        Rating = json.GetCount("rating"),
        Comment = json.GetText("comment"),
        CreatedAt = json.GetDate("create")
    };
}