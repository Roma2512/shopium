using Shopium.ViewModels;

namespace Shopium.Views.Auth;

public partial class SellerRegisterPage : ContentPage
{
    public SellerRegisterPage(SellerRegisterViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
