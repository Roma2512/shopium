using Shopium.Models;

namespace Shopium.Services;

public interface INavigator
{
    void ShowAuth();
    void ShowMain(User user);
    Task PushAsync<TPage>() where TPage : Page;
    Task GoToAsync(string route);
    Task GoToAsync(string route, IDictionary<string, object> parameters);
    Task GoBackAsync(IDictionary<string, object> parameters);
}
