using Shopium.Services;

namespace Shopium.Views.Shared;

public partial class PlaceholderPage : ContentPage
{
    public PlaceholderPage(string titleKey)
    {
        InitializeComponent();
        SetBinding(TitleProperty, new Binding($"[{titleKey}]", source: LocalizationService.Instance));
    }
}
