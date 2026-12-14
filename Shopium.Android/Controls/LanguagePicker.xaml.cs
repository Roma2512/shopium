using Shopium.Services;

namespace Shopium.Controls;

public partial class LanguagePicker : ContentView
{
    // порядок совпадает со списком в разметке
    private static readonly string[] Codes = ["ru", "fi", "en"];

    public LanguagePicker()
    {
        InitializeComponent();
        Languages.SelectedIndex = Array.IndexOf(Codes, LocalizationService.Instance.Language);
    }

    private void OnSelectedIndexChanged(object? sender, EventArgs e)
    {
        if (Languages.SelectedIndex >= 0)
            LocalizationService.Instance.SetLanguage(Codes[Languages.SelectedIndex]);
    }
}
