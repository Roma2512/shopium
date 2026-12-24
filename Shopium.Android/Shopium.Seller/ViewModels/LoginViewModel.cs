using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class LoginViewModel(SessionService session, INavigator navigator) : BaseViewModel
{
    [ObservableProperty]
    private string _username = "";

    [ObservableProperty]
    private string _password = "";

    [RelayCommand]
    private async Task LoginAsync()
    {
        if (string.IsNullOrWhiteSpace(Username) || string.IsNullOrEmpty(Password))
        {
            ErrorKey = "ErrorEmptyFields";
            return;
        }

        await RunAsync(async () =>
        {
            var user = await session.LoginAsync(Username.Trim(), Password);
            if (user.Role == UserRole.Admin)
                ErrorKey = "AdminUseWebsite";
            else
                navigator.ShowPending();
        });
    }
}
