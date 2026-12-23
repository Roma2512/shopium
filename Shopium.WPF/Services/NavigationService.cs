using Shopium.WPF.Views;
using System.Windows;
using System.Windows.Controls;

namespace Shopium.WPF.Services
{
    public static class NavigationService
    {
        public static void NavigateTo(UserControl page)
        {
            if (Application.Current.MainWindow is MainWindow mainWindow)
            {
                mainWindow.HostPageControl.Content = page;
                mainWindow.Title = page switch
                {
                    Seller_MainPage => "Shopium Business",
                    Admin_MainPage => "Shopium Panel",
                    _ => "Shopium"
                };
                mainWindow.MinWidth = page switch
                {
                    Admin_MainPage => 980,
                    _ => 932
                };
            }
        }
    }
}