using CommunityToolkit.Maui.Alerts;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Services;
using Shopium.Views.Customer;

namespace Shopium.ViewModels;

public partial class CheckoutViewModel(ICartService carts, IOrderService orders, INavigator navigator) : BaseViewModel
{
    [ObservableProperty]
    private string _address = "";

    [ObservableProperty]
    private decimal _total;

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () => Total = (await carts.GetAsync()).Total);

    [RelayCommand]
    private async Task OrderAsync()
    {
        if (string.IsNullOrWhiteSpace(Address))
        {
            ErrorKey = "ErrorAddressEmpty";
            return;
        }

        await RunAsync(async () =>
        {
            await orders.CheckoutAsync(Address.Trim());
            await Toast.Make(LocalizationService.Instance["OrderPlaced"]).Show();
            await navigator.GoToAsync("..");
            await navigator.GoToAsync(nameof(OrderHistoryPage));
        });
    }
}