using CommunityToolkit.Mvvm.Input;
using Shopium.Services;
using Shopium.Views.Auth;
using Shopium.Views.Shared;

namespace Shopium.ViewModels;

public partial class WelcomeViewModel(INavigator navigator) : BaseViewModel
{
#if DEBUG
    public bool IsDebug => true;
#else
    public bool IsDebug => false;
#endif

    [RelayCommand]
    private Task LoginAsync() => navigator.PushAsync<LoginPage>();

    [RelayCommand]
    private Task RegisterCustomerAsync() => navigator.PushAsync<CustomerRegisterPage>();

    [RelayCommand]
    private Task RegisterSellerAsync() => navigator.PushAsync<SellerRegisterPage>();

    [RelayCommand]
    private Task ShowStatesAsync() => navigator.PushAsync<StatesDemoPage>();
}
