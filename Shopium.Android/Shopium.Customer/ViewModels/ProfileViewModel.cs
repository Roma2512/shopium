using CommunityToolkit.Mvvm.Input;
using Shopium.Services;
using Shopium.Views.Customer;

namespace Shopium.ViewModels;

public partial class ProfileViewModel(SessionService session, INavigator navigator) : BaseViewModel
{
    public string Username => session.CurrentUser?.Username ?? "";
    public string Email => session.CurrentUser?.Email ?? "";

    public void Refresh()
    {
        OnPropertyChanged(nameof(Username));
        OnPropertyChanged(nameof(Email));
    }

    [RelayCommand]
    private Task OpenOrdersAsync() => navigator.GoToAsync(nameof(OrderHistoryPage));

    [RelayCommand]
    private Task OpenSettingsAsync() => navigator.GoToAsync(nameof(SettingsPage));

    [RelayCommand]
    private void Logout()
    {
        session.Logout();
        navigator.ShowAuth();
    }
}