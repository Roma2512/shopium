namespace Shopium.Services;

public interface INavigator
{
    void ShowAuth();
    void ShowPending();
    void ShowMain();
    Task PushAsync<TPage>() where TPage : Page;
    Task GoToAsync(string route);
    Task GoToAsync(string route, IDictionary<string, object> parameters);
}
