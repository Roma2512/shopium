using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;
using Shopium.Views.Customer;

namespace Shopium.ViewModels;

public partial class ProductDetailsViewModel(
    IStoreService stores, ICategoryService categories, INavigator navigator) : BaseViewModel, IQueryAttributable
{
    [ObservableProperty]
    private Product? _product;

    [ObservableProperty]
    private Store? _store;

    [ObservableProperty]
    private string _categoryName = "";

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
        Store = await stores.GetAsync(Product!.StoreId);
        var all = await categories.GetCategoriesAsync();
        CategoryName = all.FirstOrDefault(c => c.Id == Product.CategoryId)?.Name ?? "";
    });

    [RelayCommand]
    private Task OpenStoreAsync() =>
        navigator.GoToAsync(nameof(StorePage), new Dictionary<string, object> { ["storeId"] = Product!.StoreId });
}
