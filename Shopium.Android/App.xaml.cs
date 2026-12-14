using Shopium.Services;

namespace Shopium;

public partial class App : Application
{
    private readonly SessionService _session;
    private readonly INavigator _navigator;

    public App(SessionService session, INavigator navigator)
    {
        InitializeComponent();
        UserAppTheme = AppTheme.Light;
        _session = session;
        _navigator = navigator;
    }

    protected override Window CreateWindow(IActivationState? activationState)
    {
        var window = new Window(new ContentPage
        {
            Content = new ActivityIndicator { IsRunning = true, VerticalOptions = LayoutOptions.Center }
        });
        window.Created += async (_, _) => await OpenStartPageAsync();
        return window;
    }

    private async Task OpenStartPageAsync()
    {
        var user = await _session.RestoreAsync();
        if (user is null)
            _navigator.ShowAuth();
        else
            _navigator.ShowMain(user);
    }
}
