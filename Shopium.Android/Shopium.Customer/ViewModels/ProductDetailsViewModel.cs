using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class ProductDetailsViewModel(ICategoryService categories) : BaseViewModel, IQueryAttributable
{
    [ObservableProperty]
    private Product? _product;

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
        var all = await categories.GetCategoriesAsync();
        CategoryName = all.FirstOrDefault(c => c.Id == Product!.CategoryId)?.Name ?? "";
    });
}