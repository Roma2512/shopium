using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Helpers;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class CustomerRegisterViewModel(SessionService session, INavigator navigator) : BaseViewModel
{
    [ObservableProperty]
    private string _username = "";

    [ObservableProperty] 
    private string _email = "";

    [ObservableProperty]
    private string _password = "";

    [ObservableProperty]
    private string _passwordRepeat = "";

    [RelayCommand]
    private async Task RegisterAsync()
    {
        ErrorKey = RegistrationValidator.Validate(Password, PasswordRepeat, Username, _email);
        if (HasError)
            return;

        await RunAsync(async () =>
        {
            var user = await session.RegisterCustomerAsync(Username.Trim(), Email.Trim(), Password);
            navigator.ShowMain(user);
        });
    }
}
