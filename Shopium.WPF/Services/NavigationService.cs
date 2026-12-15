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
            }
        }
    }
}