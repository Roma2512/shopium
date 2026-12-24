using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Helpers;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class SellerRegisterViewModel(SessionService session, IStoreService stores, INavigator navigator)
    : BaseViewModel
{
    [ObservableProperty]
    private string _username = "";

    [ObservableProperty]
    private string _email = "";

    [ObservableProperty]
    private string _password = "";

    [ObservableProperty]
    private string _passwordRepeat = "";

    [ObservableProperty]
    private string _storeName = "";

    [RelayCommand]
    private async Task RegisterAsync()
    {
        ErrorKey = RegistrationValidator.Validate(Password, PasswordRepeat, Username, Email, StoreName);
        if (!HasError && StoreName.Trim().Length is < 4 or > 70)
            ErrorKey = "ErrorBadStoreName";
        if (HasError)
            return;

        await RunAsync(async () =>
        {
            await session.RegisterCustomerAsync(Username.Trim(), Email.Trim(), Password);
            try
            {
                await stores.CreateAsync(StoreName.Trim());
            }
            finally
            {
                navigator.ShowPending();
            }
        });
    }
}
