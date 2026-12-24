using Shopium.ViewModels;

namespace Shopium.Views.Seller;

public partial class SellerProductsPage : ContentPage
{
    public SellerProductsPage(SellerProductsViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((SellerProductsViewModel)BindingContext).LoadCommand.Execute(null);
    }
}