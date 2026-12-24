using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Services;
using System.Security.Cryptography.X509Certificates;

namespace Shopium.ViewModels;

public partial class DashboardViewModel : SellerViewModel
{
    private readonly ISellerOrderService _orders;
    private readonly ISellerProductService _products;

    [ObservableProperty]
    private string _storeName = "";

    [ObservableProperty]
    private SellerStatistics? _data;

    public DashboardViewModel(ISellerOrderService orders, ISellerProductService products, IStoreService stores,
        INavigator navigator) : base(stores, navigator)
    {
        _orders = orders;
        _products = products;
    }

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () =>
    {
        if (await GetActiveStoreAsync() is not { } store)
            return;

        StoreName = store.Name;
        Data = SellerStatistics.Build(await _orders.GetAllAsync(store.Id), await _products.GetAllAsync(store.Id));
    });
}