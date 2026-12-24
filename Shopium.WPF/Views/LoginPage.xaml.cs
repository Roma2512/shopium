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
using Shopium.WPF.Models;
using Shopium.WPF.Services;
using NavigationService = Shopium.WPF.Services.NavigationService;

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
            try
            {
                Debug.WriteLine($"[DEBUG] result: {result}");
                if (result.GetProperty("ok").GetBoolean())
                {
                    var _token = result.GetProperty("token").GetString();
                    if (_token == null) return;
                    UserModel currentuser = new UserModel();
                    Debug.WriteLine($"TOKEN - {_token}");
                    currentuser.Token = _token;
                    currentuser.BuildUser(
                        Api.Post("auth", new { token = _token })
                        );
                    currentuser.Token = _token;
                    Debug.WriteLine(currentuser);
                    AppState.CurrentUser = currentuser;
                    switch (AppState.CurrentUser.Role)
                    {
                        case "admin":
                            NavigationService.NavigateTo(new Admin_MainPage());
                            break;
                        case "seller":
                            NavigationService.NavigateTo(new Seller_MainPage());
                            break;
                        default:
                            MessageBox.Show("App available only for sellers", "Access error");
                            break;
                    }
                }
                else
                {
                    var a = result.GetProperty("err").GetInt32() == 1 ? "Неверный логин или пароль" : "Unexpected error";
                    MessageBox.Show(a,"Error");
                }
            } catch (InvalidOperationException iex) {
                Debug.WriteLine($"[Invalid Operation]: {iex}");
                return;
            } catch (Exception ex) {
                Debug.WriteLine($"[Unexpected error]: {ex}");
                return;
            }

        }

        private void RegisterButton_Click(object sender, MouseButtonEventArgs e) => NavigationService.NavigateTo(new RegisterPage());
    }
}
