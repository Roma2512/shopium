using Shopium.ViewModels;

namespace Shopium.Views.Auth;

public partial class CustomerRegisterPage : ContentPage
{
    public CustomerRegisterPage(CustomerRegisterViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
