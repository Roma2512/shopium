using CommunityToolkit.Mvvm.Input;
using Shopium.Services;
using Shopium.Views.Auth;

namespace Shopium.ViewModels;

public partial class WelcomeViewModel(INavigator navigator) : BaseViewModel
{
    [RelayCommand]
    private Task LoginAsync() => navigator.PushAsync<LoginPage>();

    [RelayCommand]
    private Task RegisterCustomerAsync() => navigator.PushAsync<CustomerRegisterPage>();
}