using Shopium.ViewModels;

namespace Shopium.Views.Seller;

public partial class SellerDashboardPage : ContentPage
{
    public SellerDashboardPage(SellerDashboardViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((SellerDashboardViewModel)BindingContext).LoadCommand.Execute(null);
    }
}
