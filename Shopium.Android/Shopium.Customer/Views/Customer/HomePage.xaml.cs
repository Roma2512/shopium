using Shopium.ViewModels;

namespace Shopium.Views.Customer;

public partial class HomePage : ContentPage
{
    public HomePage(HomeViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        _ = ((HomeViewModel)BindingContext).EnsureLoadedAsync();
        ((HomeViewModel)BindingContext).RefreshGreeting();
    }
}
