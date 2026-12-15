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

        private async void LoginButton_Click(object sender, RoutedEventArgs e)
        {
            JsonElement result;
            try
            {
                result = await Api.PostAsync("login", new
                {
                    identifier = LoginBox.Text,
                    password = PassBox.Password
                });
            }
            catch (Exception ex)
            {
                Debug.WriteLine($"[DEBUG] | Login Post | - {ex.Message}");
                return;
            }
            
            
            if (result.GetProperty("ok").GetBoolean())
            {
                var token = result.GetProperty("token").GetString();
                Debug.WriteLine(token);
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
