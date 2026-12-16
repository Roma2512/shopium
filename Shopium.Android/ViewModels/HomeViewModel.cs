using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;
using Shopium.Views.Customer;

namespace Shopium.ViewModels;

public partial class HomeViewModel(
    SessionService session, IProductService products, ICategoryService categoryService, INavigator navigator)
    : BaseViewModel
{
    private const int SectionSize = 6;

    private bool _isLoaded;

    [ObservableProperty]
    private string _searchText = "";

    [ObservableProperty]
    private Product? _selectedProduct;

    [ObservableProperty]
    private Category? _selectedCategory;

    public string Greeting => string.Format(LocalizationService.Instance["Greeting"], session.CurrentUser?.Username);

    public ObservableCollection<Category> Categories { get; } = [];
    public ObservableCollection<Product> Popular { get; } = [];
    public ObservableCollection<Product> Newest { get; } = [];
    public ObservableCollection<Product> Recommended { get; } = [];

    public Task EnsureLoadedAsync() => _isLoaded ? Task.CompletedTask : LoadAsync();

    protected override void OnLanguageChanged()
    {
        base.OnLanguageChanged();
        OnPropertyChanged(nameof(Greeting));
    }

    partial void OnSelectedProductChanged(Product? value)
    {
        if (value is null)
            return;

        SelectedProduct = null;
        _ = navigator.GoToAsync(nameof(ProductDetailsPage), new Dictionary<string, object> { ["product"] = value });
    }

    partial void OnSelectedCategoryChanged(Category? value)
    {
        if (value is null)
            return;

        SelectedCategory = null;
        _ = ShowCatalogAsync(value, "");
    }

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () =>
    {
        var popular = products.GetProductsAsync(new ProductQuery { Sort = ProductSort.Popularity, PageSize = SectionSize });
        var newest = products.GetProductsAsync(new ProductQuery { Sort = ProductSort.Newest, PageSize = SectionSize });
        var recommended = products.GetProductsAsync(new ProductQuery { OnlyFeatured = true, PageSize = SectionSize });
        var allCategories = categoryService.GetCategoriesAsync();
        await Task.WhenAll(popular, newest, recommended, allCategories);

        Fill(Popular, (await popular).Items);
        Fill(Newest, (await newest).Items);
        Fill(Recommended, (await recommended).Items);
        Fill(Categories, await allCategories);
        _isLoaded = true;
    });

    [RelayCommand]
    private async Task SearchAsync()
    {
        await ShowCatalogAsync(new Category(), SearchText.Trim());
        SearchText = "";
    }

    [RelayCommand]
    private Task OpenCatalogAsync() => ShowCatalogAsync(new Category(), "");

    [RelayCommand]
    private Task OpenCartAsync() => navigator.GoToAsync("//cart");

    private Task ShowCatalogAsync(Category category, string search) =>
        navigator.GoToAsync("//catalog", new Dictionary<string, object> { ["category"] = category, ["search"] = search });

    private static void Fill<T>(ObservableCollection<T> target, IEnumerable<T> source)
    {
        target.Clear();
        foreach (var item in source)
            target.Add(item);
    }
}
