using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class OrderHistoryViewModel(IOrderService orderService) : BaseViewModel
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private IReadOnlyList<Order> _orders = [];

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private bool _isLoaded;

    [ObservableProperty]
    private bool _isRefreshing;

    public bool IsEmpty => IsLoaded && Orders.Count == 0;

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () =>
    {
        Orders = await orderService.GetMineAsync();
        IsLoaded = true;
    });
    [RelayCommand]
    private async Task RefreshAsync()
    {
        try
        {
            Orders = await orderService.GetMineAsync();
            IsLoaded = true;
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

}
