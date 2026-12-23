using CommunityToolkit.Maui.Alerts;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class ProductDetailsViewModel(IProductService products, ICategoryService categories, ICartService cart,
    IReviewService reviewService, SessionService session) : BaseViewModel, IQueryAttributable
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(InStock), nameof(IsOutOfStock))]
    private Product? _product;

    [ObservableProperty]
    private string _categoryName = "";

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasReviews), nameof(HasNoReviews), nameof(AverageRating))]
    private IReadOnlyList<Review> _reviews = [];

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasMyReview), nameof(CanAddReview))]
    private Review? _myReview;

    [ObservableProperty]
    private int _rating = 5;

    [ObservableProperty]
    private string _comment = "";

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasReviewError))]
    private string _reviewError = "";

    public bool InStock => Product is { Stock: > 0 };
    public bool IsOutOfStock => Product is { Stock: < 1 };
    public bool HasReviews => Reviews.Count > 0;
    public bool HasNoReviews => !HasReviews;
    public double AverageRating => HasReviews ? Reviews.Average(r => r.Rating) : 0;
    public bool HasMyReview => MyReview is not null;
    public bool CanAddReview => MyReview is null;
    public bool HasReviewError => ReviewError.Length > 0;
    public IReadOnlyList<int> Ratings { get; } = [5, 4, 3, 2, 1];

    public void ApplyQueryAttributes(IDictionary<string, object> query)
    {
        if (Product is not null || !query.TryGetValue("product", out var value))
            return;

        Product = (Product)value;
        LoadCommand.Execute(null);
    }

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () =>
    {
        var fresh = await products.GetAsync(Product!.Id) ?? throw new ServiceException(ServiceError.NotFound);
        Product = fresh;
        var all = await categories.GetCategoriesAsync();
        CategoryName = all.FirstOrDefault(c => c.Id == fresh.CategoryId)?.Name ?? "—";
        await LoadReviewsAsync();
    });

    [RelayCommand]
    private Task AddToCartAsync() => RunAsync(async () =>
    {
        await cart.AddAsync(Product!.Id);
        await Toast.Make(LocalizationService.Instance["AddedToCart"]).Show();
    });

    [RelayCommand]
    private Task SaveReviewAsync() => ChangeReviewsAsync(() => MyReview is null
        ? reviewService.AddAsync(Product!.Id, Rating, Comment.Trim())
        : reviewService.UpdateAsync(MyReview.Id, Rating, Comment.Trim()));

    [RelayCommand]
    private Task DeleteReviewAsync() => ChangeReviewsAsync(() => reviewService.DeleteAsync(MyReview!.Id));

    private async Task ChangeReviewsAsync(Func<Task> change)
    {
        ReviewError = "";
        try
        {
            await change();
            await LoadReviewsAsync();
        }
        catch (ServiceException ex)
        {
            ReviewError = LocalizationService.Instance[$"Error{ex.Error}"];
        }
    }

    private async Task LoadReviewsAsync()
    {
        Reviews = await reviewService.GetAsync(Product!.Id);
        MyReview = Reviews.FirstOrDefault(r => r.UserId == session.CurrentUser?.Id);
        Rating = MyReview?.Rating ?? 5;
        Comment = MyReview?.Comment ?? "";
    }
}