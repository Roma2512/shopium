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
using Shopium.WPF.Model;

namespace Shopium.WPF.Views;
public partial class MainPage : UserControl
{
    UserModel currentUser;
    public MainPage(UserModel _user)
    {
        currentUser = _user;
        InitializeComponent();
    }

    //private async void Button_Click(object sender, RoutedEventArgs e)
    //{
    //    List<ProductModel> prods = await ProductModel.BuildProducts(Api.Post("products"));
    //    Debug.WriteLine(prods[0]);
    //    Debug.WriteLine(prods[1]);
    //    Debug.WriteLine(prods[2]);
    //    Debug.WriteLine(prods[3]);
    //    Debug.WriteLine(prods[4]);
    //}
}