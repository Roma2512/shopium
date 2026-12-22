using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class OrderHistoryViewModel(IOrderService orderService) : BaseViewModel
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private IReadOnlyList<OrderGroup> _groups = [];

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private bool _isLoaded;

    [ObservableProperty]
    private bool _isRefreshing;

    private IReadOnlyList<Order> _orders = [];

    public bool IsEmpty => IsLoaded && Groups.Count == 0;

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () => Show(await orderService.GetMineAsync()));

    [RelayCommand]
    private async Task RefreshAsync()
    {
        try
        {
            Show(await orderService.GetMineAsync());
            ErrorKey = null;
        }
        catch (ServiceException ex)
        {
            ErrorKey = $"Error{ex.Error}";
        }
        finally
        {
            IsRefreshing = false;
        }
    }

    protected override void OnLanguageChanged()
    {
        base.OnLanguageChanged();
        Show(_orders);
    }

    private void Show(IReadOnlyList<Order> orders)
    {
        _orders = orders;
        Groups = OrderGroup.Build(orders, LocalizationService.Instance["OrderFrom"]);
        IsLoaded = true;
    }
}