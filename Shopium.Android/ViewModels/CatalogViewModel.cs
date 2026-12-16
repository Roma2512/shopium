using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Helpers;
using Shopium.Models;
using Shopium.Services;
using Shopium.Views.Customer;

namespace Shopium.ViewModels;

public record SortOption(ProductSort Sort, string Title);

public partial class CatalogViewModel : BaseViewModel, IQueryAttributable
{
    private readonly IProductService _productService;
    private readonly INavigator _navigator;

    private CancellationTokenSource? _loadCancellation;
    private CancellationTokenSource? _searchDelay;
    private ProductSort _sort;
    private Category? _category;
    private decimal? _minPrice;
    private decimal? _maxPrice;
    private int _page;
    private bool _hasMore;
    private bool _isLoaded;

    [ObservableProperty]
    private string _searchText = "";

    [ObservableProperty]
    private string _minPriceText = "";

    [ObservableProperty]
    private string _maxPriceText = "";

    [ObservableProperty]
    private IReadOnlyList<SortOption> _sortOptions = [];

    [ObservableProperty]
    private SortOption? _selectedSort;

    [ObservableProperty]
    private bool _areFiltersVisible;

    [ObservableProperty]
    private Product? _selectedProduct;

    public CatalogViewModel(IProductService productService, INavigator navigator)
    {
        _productService = productService;
        _navigator = navigator;
        BuildSortOptions();
    }

    public ObservableCollection<Product> Products { get; } = [];

    public string CategoryTitle => _category?.Name ?? LocalizationService.Instance["AllCategories"];

    public bool IsFirstLoading => IsBusy && Products.Count == 0;
    public bool IsLoadingMore => IsBusy && Products.Count > 0;
    public bool IsEmpty => !IsBusy && !HasError && Products.Count == 0;

    public Task EnsureLoadedAsync() => _isLoaded ? Task.CompletedTask : ReloadAsync();

    public void ApplyQueryAttributes(IDictionary<string, object> query)
    {
        // с главной приходит и категория, и текст поиска: прежние фильтры сбрасываются
        var fromHome = query.TryGetValue("search", out var search);
        if (fromHome)
        {
            ClearFilters();
            SearchText = (string)search!;
            _searchDelay?.Cancel();
        }

        if (query.TryGetValue("category", out var value))
        {
            var category = (Category)value;
            _category = category.Id == 0 ? null : category;
        }
        else if (!fromHome)
        {
            return;
        }

        OnPropertyChanged(nameof(CategoryTitle));
        _ = ReloadAsync();
    }

    protected override void OnLanguageChanged()
    {
        base.OnLanguageChanged();
        BuildSortOptions();
        OnPropertyChanged(nameof(CategoryTitle));
        // перечитываем список, чтобы цены отформатировались под новый язык
        if (_isLoaded)
            _ = ReloadAsync();
    }

    partial void OnSearchTextChanged(string value) => _ = SearchAfterDelayAsync();

    partial void OnSelectedProductChanged(Product? value)
    {
        if (value is null)
            return;

        SelectedProduct = null;
        _ = _navigator.GoToAsync(nameof(ProductDetailsPage), new Dictionary<string, object> { ["product"] = value });
    }

    partial void OnSelectedSortChanged(SortOption? value)
    {
        if (value is null || value.Sort == _sort)
            return;

        _sort = value.Sort;
        _ = ReloadAsync();
    }

    [RelayCommand]
    private Task ReloadAsync() => LoadPageAsync(reset: true);

    [RelayCommand]
    private Task LoadMoreAsync() => LoadPageAsync(reset: false);

    [RelayCommand]
    private void ToggleFilters() => AreFiltersVisible = !AreFiltersVisible;

    [RelayCommand]
    private Task OpenCategoriesAsync() => _navigator.GoToAsync(nameof(CategoryPage));

    [RelayCommand]
    private Task ApplyPriceAsync()
    {
        if (!PriceParser.TryParse(MinPriceText, out var min) ||
            !PriceParser.TryParse(MaxPriceText, out var max) ||
            min > max)
        {
            ErrorKey = "ErrorPriceRange";
            return Task.CompletedTask;
        }

        _minPrice = min;
        _maxPrice = max;
        AreFiltersVisible = false;
        return ReloadAsync();
    }

    [RelayCommand]
    private Task ResetFiltersAsync()
    {
        ClearFilters();
        OnPropertyChanged(nameof(CategoryTitle));
        return ReloadAsync();
    }

    private void ClearFilters()
    {
        // _sort меняется раньше SelectedSort, чтобы сброс не запустил лишнюю загрузку
        _sort = ProductSort.Default;
        SelectedSort = SortOptions[0];
        SearchText = "";
        _searchDelay?.Cancel();
        MinPriceText = MaxPriceText = "";
        _minPrice = _maxPrice = null;
        _category = null;
    }

    private void BuildSortOptions()
    {
        var text = LocalizationService.Instance;
        SortOptions =
        [
            new(ProductSort.Default, text["SortDefault"]),
            new(ProductSort.PriceAscending, text["SortPriceAscending"]),
            new(ProductSort.PriceDescending, text["SortPriceDescending"]),
            new(ProductSort.Popularity, text["SortPopularity"])
        ];
        SelectedSort = SortOptions.First(o => o.Sort == _sort);
    }

    private async Task SearchAfterDelayAsync()
    {
        _searchDelay?.Cancel();
        var delay = _searchDelay = new CancellationTokenSource();
        try
        {
            await Task.Delay(400, delay.Token);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        await ReloadAsync();
    }

    private async Task LoadPageAsync(bool reset)
    {
        if (!reset && (IsBusy || !_hasMore))
            return;

        // новый поиск отменяет предыдущий, чтобы старый ответ не перезаписал новый
        _loadCancellation?.Cancel();
        var cancellation = _loadCancellation = new CancellationTokenSource();

        if (reset)
        {
            Products.Clear();
            _page = 0;
            _hasMore = false;
        }

        ErrorKey = null;
        IsBusy = true;
        NotifyState();
        try
        {
            var query = new ProductQuery
            {
                Search = SearchText,
                CategoryId = _category?.Id,
                MinPrice = _minPrice,
                MaxPrice = _maxPrice,
                Sort = _sort,
                Page = _page + 1
            };
            var page = await _productService.GetProductsAsync(query, cancellation.Token);
            if (cancellation.IsCancellationRequested)
                return;

            foreach (var product in page.Items)
                Products.Add(product);

            _page = query.Page;
            _hasMore = page.HasMore;
            _isLoaded = true;
        }
        catch (OperationCanceledException) when (cancellation.IsCancellationRequested)
        {
        }
        catch (ServiceException ex)
        {
            ErrorKey = $"Error{ex.Error}";
        }
        finally
        {
            if (cancellation == _loadCancellation)
            {
                IsBusy = false;
                NotifyState();
            }
        }
    }

    private void NotifyState()
    {
        OnPropertyChanged(nameof(IsFirstLoading));
        OnPropertyChanged(nameof(IsLoadingMore));
        OnPropertyChanged(nameof(IsEmpty));
    }
}
