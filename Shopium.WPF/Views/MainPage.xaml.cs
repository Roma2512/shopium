using Shopium.WPF.Localization;
using Shopium.WPF.Models;
using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Data;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Navigation;
using System.Windows.Shapes;
namespace Shopium.WPF.Views
{
    public partial class MainPage : UserControl
    {
        private UserModel currentUser;
        private ObservableCollection<ProductModel> _products = new();
        public MainPage(UserModel us)
        {
            Debug.WriteLine(2222222222222222);
            currentUser = us;
            Debug.WriteLine($"[User]: /// {us} \\\\\\");
            InitializeComponent();
            Debug.WriteLine(444444444444444);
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
        private void Refresh_Click(object sender, RoutedEventArgs e)
        {
        }

        private void ProfileButton_Click(object sender, RoutedEventArgs e)
        {
            var menu = ProfileButton.ContextMenu;
            if (menu == null) return;
            menu.PlacementTarget = ProfileButton;
            menu.Placement = PlacementMode.Bottom;
            menu.IsOpen = true;
        }

        private void MenuProfile_Click(object sender, RoutedEventArgs e)
        {
            ShowStub(LocalizationManager.Instance["Menu.Profile"]);
        }

        private void MenuSettings_Click(object sender, RoutedEventArgs e)
        {
            ShowStub(LocalizationManager.Instance["Menu.Settings"]);
        }

        private void MenuLanguageCurrency_Click(object sender, RoutedEventArgs e)
        {
            var window = new LanguageCurrencyWindow { Owner = Window.GetWindow(this) };
            window.ShowDialog();
        }

        private void MenuLogout_Click(object sender, RoutedEventArgs e)
        {
            ShowStub(LocalizationManager.Instance["Menu.Logout"]);
        }

        private void Orders_Click(object sender, RoutedEventArgs e)
        {
            MainContent.Visibility = Visibility.Collapsed;
            OrdersPlaceholder.Visibility = Visibility.Visible;
        }

        private void BackFromOrders_Click(object sender, RoutedEventArgs e)
        {
            OrdersPlaceholder.Visibility = Visibility.Collapsed;
            MainContent.Visibility = Visibility.Visible;
        }

        private void ShowStub(string caption)
        {
            Debug.WriteLine($"[ShowStub]: {caption}");
            MessageBox.Show(LocalizationManager.Instance["Stub.NotImplemented"], caption,
                MessageBoxButton.OK, MessageBoxImage.Information);
            
        }
            
    }
}