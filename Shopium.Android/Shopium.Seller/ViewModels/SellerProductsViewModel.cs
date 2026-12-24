using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;
using Shopium.Views.Seller;

namespace Shopium.ViewModels;

public partial class SellerProductsViewModel : SellerViewModel
{
    private readonly ISellerProductService _products;
    private IReadOnlyList<Product> _all = [];
    private bool _isLoaded;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private IReadOnlyList<Product> _items = [];

    [ObservableProperty]
    private IReadOnlyList<string> _filters = BuildFilters();

    [ObservableProperty]
    private int _filterIndex;

    [ObservableProperty]
    private bool _isRefreshing;

    public SellerProductsViewModel(ISellerProductService products, IStoreService stores, INavigator navigator)
        : base(stores, navigator) => _products = products;

    public bool IsEmpty => _isLoaded && Items.Count == 0;

    partial void OnFilterIndexChanged(int value) => Apply();

    protected override void OnLanguageChanged()
    {
        base.OnLanguageChanged();
        var index = FilterIndex;
        Filters = BuildFilters();
        FilterIndex = index;
        Apply();
    }

    [RelayCommand]
    private Task LoadAsync() => RunAsync(FetchAsync);

    [RelayCommand]
    private async Task RefreshAsync()
    {
        await LoadAsync();
        IsRefreshing = false;
    }

    [RelayCommand]
    private Task AddAsync() => Navigator.GoToAsync(nameof(ProductFormPage));

    [RelayCommand]
    private Task OpenAsync(Product product) => Navigator.GoToAsync(nameof(ProductFormPage),
        new Dictionary<string, object> { ["product"] = product });

    private async Task FetchAsync()
    {
        if (await GetActiveStoreAsync() is not { } store)
            return;

        _all = await _products.GetAllAsync(store.Id);
        _isLoaded = true;
        Apply();
    }

    private void Apply() => Items = FilterIndex > 0
        ? _all.Where(p => p.Status == (ProductStatus)(FilterIndex - 1)).ToList()
        : _all.ToList();

    private static IReadOnlyList<string> BuildFilters() => Enum.GetNames<ProductStatus>()
        .Select(name => LocalizationService.Instance[$"ProductStatus{name}"])
        .Prepend(LocalizationService.Instance["AllStatuses"])
        .ToList();
}