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
                    Admin_MainPage => 985,
                    Seller_MainPage => 1100,
                    _ => 932
                };
                mainWindow.MinHeight = page switch
                {
                    Admin_MainPage => 550,
                    Seller_MainPage => 600,
                    _ => 500
                };
            }
        }
    }
}