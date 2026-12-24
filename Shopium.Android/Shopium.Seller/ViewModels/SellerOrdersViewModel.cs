using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class SellerOrdersViewModel : SellerViewModel
{
    private readonly ISellerOrderService _orders;
    private IReadOnlyList<Order> _all = [];
    private bool _isLoaded;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private IReadOnlyList<Order> _items = [];

    [ObservableProperty]
    private IReadOnlyList<string> _filters = BuildFilters();

    [ObservableProperty]
    private int _filterIndex;

    [ObservableProperty]
    private bool _isRefreshing;

    public SellerOrdersViewModel(ISellerOrderService orders, IStoreService stores, INavigator navigator)
        : base(stores, navigator) => _orders = orders;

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
    private Task SendAsync(Order order) => ChangeAsync(order, OrderStatus.Sent);

    [RelayCommand]
    private Task DeliverAsync(Order order) => ChangeAsync(order, OrderStatus.Delivered);

    [RelayCommand]
    private async Task CancelAsync(Order order)
    {
        var text = LocalizationService.Instance;
        if (await Shell.Current.DisplayAlert(text["CancelOrder"], text["CancelOrderQuestion"], text["Yes"], text["No"]))
            await ChangeAsync(order, OrderStatus.Cancelled);
    }

    private Task ChangeAsync(Order order, OrderStatus status) => RunAsync(async () =>
    {
        await _orders.SetStatusAsync(order.Id, status);
        await FetchAsync();
    });

    private async Task FetchAsync()
    {
        if (await GetActiveStoreAsync() is not { } store)
            return;

        _all = await _orders.GetAllAsync(store.Id);
        _isLoaded = true;
        Apply();
    }

    private void Apply() => Items = FilterIndex > 0
        ? _all.Where(o => o.Status == (OrderStatus)(FilterIndex - 1)).ToList()
        : _all.ToList();

    private static IReadOnlyList<string> BuildFilters() => Enum.GetNames<OrderStatus>()
        .Select(name => LocalizationService.Instance[$"OrderStatus{name}"])
        .Prepend(LocalizationService.Instance["AllStatuses"])
        .ToList();
}