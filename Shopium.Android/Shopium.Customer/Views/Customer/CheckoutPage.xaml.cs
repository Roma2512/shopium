using Android.Content.PM;
using Shopium.ViewModels;

namespace Shopium.Views.Customer;

public partial class CheckoutPage : ContentPage
{
    public CheckoutPage(CheckoutViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((CheckoutViewModel)BindingContext).LoadCommand.Execute(null);
    }
}