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

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(PasswordToggleText))]
    private bool _isPasswordHidden = true;

    public string PasswordToggleText =>
        LocalizationService.Instance[IsPasswordHidden ? "ShowPassword" : "HidePassword"];

    protected override void OnLanguageChanged()
    {
        base.OnLanguageChanged();
        OnPropertyChanged(nameof(PasswordToggleText));
    }

    [RelayCommand]
    private void TogglePassword() => IsPasswordHidden = !IsPasswordHidden;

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
                navigator.ShowMain(user);
        });
    }
}
