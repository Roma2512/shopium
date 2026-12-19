using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;
using CommunityToolkit.Maui.Alerts;

namespace Shopium.ViewModels;

public partial class ProductDetailsViewModel(IProductService products, ICategoryService categories, ICartService cart)
    : BaseViewModel, IQueryAttributable
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(InStock), nameof(IsOutOfStock))]
    private Product? _product;

    [ObservableProperty]
    private string _categoryName = "";

    public bool InStock => Product is { Stock: > 0 };
    public bool IsOutOfStock => Product is { Stock: < 1 };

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
    });
    [RelayCommand]
    private Task AddToCartAsync() => RunAsync(async () =>
    {
        await cart.AddAsync(Product!.Id);
        await Toast.Make(LocalizationService.Instance["AddedToCart"]).Show();
    });

}