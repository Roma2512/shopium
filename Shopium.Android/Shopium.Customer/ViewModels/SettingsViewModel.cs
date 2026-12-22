using CommunityToolkit.Maui.Alerts;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Helpers;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class SettingsViewModel(SessionService session) : BaseViewModel
{
    [ObservableProperty]
    private string _username = session.CurrentUser?.Username ?? "";

    [ObservableProperty]
    private string _currentPassword = "";

    [ObservableProperty]
    private string _newPassword = "";

    [ObservableProperty]
    private string _newPasswordRepeat = "";

    [RelayCommand]
    private async Task SaveUsernameAsync()
    {
        ErrorKey = RegistrationValidator.ValidateUsername(Username);
        if (HasError)
            return;

        await RunAsync(async () =>
        {
            await session.ChangeUsernameAsync(Username.Trim());
            await Toast.Make(LocalizationService.Instance["Saved"]).Show();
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
}