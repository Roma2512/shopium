using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Helpers;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class SellerRegisterViewModel(SessionService session, INavigator navigator) : BaseViewModel
{
    [ObservableProperty]
    private string _username = "";

    [ObservableProperty]
    private string _password = "";

    [ObservableProperty]
    private string _passwordRepeat = "";

    [ObservableProperty]
    private string _storeName = "";

    [ObservableProperty]
    private string _storeDescription = "";

    [ObservableProperty]
    private string _storeAddress = "";

    [RelayCommand]
    private async Task RegisterAsync()
    {
        ErrorKey = RegistrationValidator.Validate(Password, PasswordRepeat,
            Username, StoreName, StoreDescription, StoreAddress);
        if (HasError)
            return;

        await RunAsync(async () =>
        {
            var registration = new SellerRegistration(Username.Trim(), Password,
                StoreName.Trim(), StoreDescription.Trim(), StoreAddress.Trim());
            var user = await session.RegisterSellerAsync(registration);
            navigator.ShowMain(user);
        });
    }
}
