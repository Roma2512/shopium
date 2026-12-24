using Shopium.Views.Auth;
using Shopium.Views.Seller;

namespace Shopium.Services;

public class Navigator(IServiceProvider services) : INavigator
{
    public void ShowAuth() =>
        SetRoot(new NavigationPage(services.GetRequiredService<WelcomePage>()));

    public void ShowPending() => SetRoot(services.GetRequiredService<PendingPage>());

    public void ShowMain() => SetRoot(new AppShell(services));

    public Task PushAsync<TPage>() where TPage : Page =>
        CurrentWindow.Page!.Navigation.PushAsync(services.GetRequiredService<TPage>());

    public Task GoToAsync(string route) => Shell.Current.GoToAsync(route);

    public Task GoToAsync(string route, IDictionary<string, object> parameters) =>
        Shell.Current.GoToAsync(route, new ShellNavigationQueryParameters(parameters));

    private static Window CurrentWindow => Application.Current!.Windows[0];

    private static void SetRoot(Page page) => CurrentWindow.Page = page;
}
