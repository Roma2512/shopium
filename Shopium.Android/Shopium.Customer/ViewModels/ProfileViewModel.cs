using CommunityToolkit.Mvvm.Input;
using Shopium.Services;
using Shopium.Views.Customer;

namespace Shopium.ViewModels;

public partial class ProfileViewModel(SessionService session, INavigator navigator) : BaseViewModel
{
    public string Username => session.CurrentUser?.Username ?? "";

    [RelayCommand]
    private void Logout()
    {
        session.Logout();
        navigator.ShowAuth();
    }
    [RelayCommand]
    private Task OpenOrdersAsync() => navigator.GoToAsync(nameof(OrderHistoryPage));
}
