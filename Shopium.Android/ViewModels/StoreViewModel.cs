using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;
using Shopium.Views.Customer;

namespace Shopium.ViewModels;

public partial class StoreViewModel(
    IStoreService stores, IProductService products, INavigator navigator) : BaseViewModel, IQueryAttributable
{
    private int _storeId;

    [ObservableProperty]
    private Store? _store;

    [ObservableProperty]
    private Product? _selectedProduct;

    public ObservableCollection<Product> Products { get; } = [];

    public void ApplyQueryAttributes(IDictionary<string, object> query)
    {
        if (_storeId != 0 || !query.TryGetValue("storeId", out var value))
            return;

        _storeId = (int)value;
        LoadCommand.Execute(null);
    }

    partial void OnSelectedProductChanged(Product? value)
    {
        if (value is null)
            return;

        SelectedProduct = null;
        _ = navigator.GoToAsync(nameof(ProductDetailsPage), new Dictionary<string, object> { ["product"] = value });
    }

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () =>
    {
        Store = await stores.GetAsync(_storeId);
        var page = await products.GetProductsAsync(new ProductQuery { StoreId = _storeId, PageSize = 100 });
        Products.Clear();
        foreach (var product in page.Items)
            Products.Add(product);
    });
}
