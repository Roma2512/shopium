using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Data;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Navigation;
using System.Windows.Shapes;
using Shopium.WPF.Models;
namespace Shopium.WPF.Views
{
    public partial class MainPage : UserControl
    {
        private UserModel currentUser;
        private List<ProductModel> _products = new();
        public MainPage(UserModel us)
        {
            currentUser = us;
            InitializeComponent();
            Loaded += async (_, _) => await LoadProductsAsync();
        }

        private async Task LoadProductsAsync()
        {
            LoadingBar.Visibility = Visibility.Visible;
            try
            {
                _products = await ProductModel.BuildProducts(Api.Post("products"));
                ProductsList.ItemsSource = _products;
            }
            finally
            {
                LoadingBar.Visibility = Visibility.Collapsed;
            }
        }

        private async void Refresh_Click(object sender, RoutedEventArgs e) => await LoadProductsAsync();
    }
}