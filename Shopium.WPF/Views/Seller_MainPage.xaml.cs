using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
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
using Shopium.WPF.ViewModels;

namespace Shopium.WPF.Views
{
    /// <summary>
    /// Логика взаимодействия для Seller_MainPage.xaml
    /// </summary>
    public partial class Seller_MainPage : UserControl
    {
        public Seller_MainPage()
        {
            //DataContext = new SellerMainVM();
            InitializeComponent();
        }
    }
}
