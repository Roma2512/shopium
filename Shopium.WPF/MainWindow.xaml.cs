using System.Windows;
using Shopium.WPF.Views;

namespace Shopium.WPF;
public partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();
        HostPageControl.Content = new LoginPage();
    }
    
}