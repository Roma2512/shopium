using Shopium.ViewModels;

namespace Shopium.Views.Seller;

public partial class ProductFormPage : ContentPage
{
    public ProductFormPage(ProductFormViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}