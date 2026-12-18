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

namespace Shopium.WPF.Views
{
    /// <summary>
    /// Логика взаимодействия для Seller_MainPage.xaml
    /// </summary>
    public partial class Seller_MainPage : UserControl
    {
        private readonly UserModel _currentUser;
        public Seller_MainPage(UserModel us)
        {
            _currentUser = us;
            InitializeComponent();
        }
    }
}
