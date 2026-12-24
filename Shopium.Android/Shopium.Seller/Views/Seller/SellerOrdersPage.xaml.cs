using Shopium.ViewModels;

namespace Shopium.Views.Seller;

public partial class SellerOrdersPage : ContentPage
{
    public SellerOrdersPage(SellerOrdersViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((SellerOrdersViewModel)BindingContext).LoadCommand.Execute(null);
    }
}