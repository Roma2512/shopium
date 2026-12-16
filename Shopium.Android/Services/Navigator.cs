using Shopium.Models;
using Shopium.Views.Auth;

namespace Shopium.Services;

public class Navigator(IServiceProvider services) : INavigator
{
    public void ShowAuth() =>
        SetRoot(new NavigationPage(services.GetRequiredService<WelcomePage>()));

    public void ShowMain(User user) => SetRoot(new AppShell(services, user.Role));

    public Task PushAsync<TPage>() where TPage : Page =>
        CurrentWindow.Page!.Navigation.PushAsync(services.GetRequiredService<TPage>());

    public Task GoToAsync(string route) => Shell.Current.GoToAsync(route);

    public Task GoToAsync(string route, IDictionary<string, object> parameters) =>
    Shell.Current.GoToAsync(route, new ShellNavigationQueryParameters(parameters));

    public Task GoBackAsync(IDictionary<string, object> parameters) =>
        Shell.Current.GoToAsync("..", new ShellNavigationQueryParameters(parameters));

    private static Window CurrentWindow => Application.Current!.Windows[0];

    // Корень заменяется целиком, поэтому кнопка «Назад» не возвращает на прошлый экран
    private static void SetRoot(Page page) => CurrentWindow.Page = page;
}
