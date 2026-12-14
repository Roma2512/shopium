namespace Shopium.Views.Shared;

// Временный экран для проверки общих элементов, виден только в Debug
public partial class StatesDemoPage : ContentPage
{
    public StatesDemoPage() => InitializeComponent();

    private void OnShowLoading(object? sender, EventArgs e) => Show(Loading);

    private void OnShowError(object? sender, EventArgs e) => Show(Error);

    private void OnShowEmpty(object? sender, EventArgs e) => Show(Empty);

    private void Show(View state)
    {
        foreach (var view in new View[] { Loading, Error, Empty })
            view.IsVisible = view == state;
    }
}
