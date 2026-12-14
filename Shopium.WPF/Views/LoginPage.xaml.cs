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

namespace Shopium.WPF.Views
{
    /// <summary>
    /// Логика взаимодействия для LoginPage.xaml
    /// </summary>
    public partial class LoginPage : UserControl
    {
        public LoginPage()
        {
            InitializeComponent();
        }

        private async Task LoginButton_ClickAsync(object sender, RoutedEventArgs e)
        {
            var result = await Api.PostAsync("login", new
            {
                identifier = LoginBox.Text,
                password = PassBox.Password
            });

            if (result.GetProperty("ok").GetBoolean())
            {
                var token = result.GetProperty("token").GetString();
                // сохраняй токен, переходи на главную
            }
            else
            {
                MessageBox.Show("Неверный логин или пароль");
            }
        }

        private void RegisterButton_Click(object sender, MouseButtonEventArgs e)
        {
            var mainWindow = Application.Current.MainWindow as MainWindow;
            if (mainWindow != null)
            {
                mainWindow.HostPageControl.Content = new RegisterPage();
            }
        }

    }
}
