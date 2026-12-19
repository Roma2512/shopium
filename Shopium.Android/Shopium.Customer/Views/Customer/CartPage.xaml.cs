using Shopium.ViewModels;

namespace Shopium.Views.Customer;

public partial class CartPage : ContentPage
{
    public CartPage(CartViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((CartViewModel)BindingContext).LoadCommand.Execute(null);
    }
}