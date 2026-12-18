namespace Shopium.Models;

public enum ProductSort
{
    Default,
    PriceAscending,
    PriceDescending,
    Popularity,
    Newest
}

public record ProductQuery
{
    public string Search { get; init; } = "";
    public int? CategoryId { get; init; }
    public int? StoreId { get; init; }
    public bool OnlyFeatured { get; init; }
    public decimal? MinPrice { get; init; }
    public decimal? MaxPrice { get; init; }
    public ProductSort Sort { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 6;
}

public record PagedResult<T>(IReadOnlyList<T> Items, bool HasMore);
