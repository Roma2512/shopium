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
    /// Логика взаимодействия для RegisterPage.xaml
    /// </summary>
    public partial class RegisterPage : UserControl
    {
        public RegisterPage()
        {
            InitializeComponent();
        }
        private void LoginButton_Click(object sender, RoutedEventArgs e)
        {
            var mainWindow = Application.Current.MainWindow as MainWindow;
            if (mainWindow != null)
            {
                mainWindow.HostPageControl.Content = new LoginPage();
            }
        }
        private async void RegisterButton_Click(object sender, RoutedEventArgs e)
        {
            JsonElement result;
            try
            {
                const string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
                string randomLetters = new string(
                 Enumerable.Repeat(alphabet, 6)
                           .Select(s => s[Random.Shared.Next(s.Length)])
                           .ToArray()
             );

                result = await Api.PostAsync("registration", new
                {
                    username = UsernameBox.Text,
                    password = PassBox.Text,
                    email = $"{randomLetters}@gmail.com"
                });
            }
            catch (Exception ex)
            {
                Debug.WriteLine($"[DEBUG] | Registration Post Error | - {ex.Message}");
                return;
            }
            

            if (result.GetProperty("ok").GetBoolean())
            {
                MessageBox.Show("Регистрация успешна!");
            }
            else
            {
                var err = result.GetProperty("err").ToString();
                MessageBox.Show($"Ошибка: {err}");
            }
        }
    }
}
