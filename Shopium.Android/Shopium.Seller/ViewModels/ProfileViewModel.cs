using CommunityToolkit.Maui.Alerts;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Helpers;
using Shopium.Services;
using System.Security.Cryptography.X509Certificates;

namespace Shopium.ViewModels;

public partial class ProfileViewModel(SessionService session, IStoreService stores, INavigator navigator)
    : BaseViewModel
{
    [ObservableProperty]
    private string _storeName = "";

    [ObservableProperty]
    private string _currentPassword = "";

    [ObservableProperty]
    private string _newPassword = "";

    [ObservableProperty]
    private string _newPasswordRepeat = "";

    public string Username => session.CurrentUser?.Username ?? "";
    public string Email => session.CurrentUser?.Email ?? "";

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () => StoreName = (await stores.GetMineAsync())?.Name ?? "");

    [RelayCommand]
    private async Task RenameAsync()
    {
        var name = StoreName.Trim();
        if (name.Length is < 4 or > 70)
        {
            ErrorKey = "ErrorBadStoreName";
            return;
        }

        var text = LocalizationService.Instance;
        if (!await Shell.Current.DisplayAlert(text["StoreName"], text["RenameWarning"], text["Yes"], text["No"]))
            return;

        await RunAsync(async () =>
        {
            await stores.RenameAsync(name);
            navigator.ShowPending();
        });
    }

    [RelayCommand]
    private async Task ChangePasswordAsync()
    {
        ErrorKey = RegistrationValidator.Validate(NewPassword, NewPasswordRepeat, CurrentPassword);
        if (HasError)
            return;

        await RunAsync(async () =>
        {
            await session.ChangePasswordAsync(CurrentPassword, NewPassword);
            CurrentPassword = NewPassword = NewPasswordRepeat = "";
            await Toast.Make(LocalizationService.Instance["Saved"]).Show();
        });
    }

    [RelayCommand]
    private void Logout()
    {
        session.Logout();
        navigator.ShowAuth();
    }
}