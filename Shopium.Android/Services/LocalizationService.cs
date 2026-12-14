using System.ComponentModel;
using System.Globalization;
using System.Resources;
using CommunityToolkit.Mvvm.Messaging;

namespace Shopium.Services;

public record LanguageChangedMessage;

public class LocalizationService : INotifyPropertyChanged
{
    private const string LanguageKey = "language";
    private const string DefaultLanguage = "ru";

    private readonly ResourceManager _resources = new(
        "Shopium.Resources.Localization.AppResources",
        typeof(LocalizationService).Assembly);

    private CultureInfo _culture = CultureInfo.GetCultureInfo(DefaultLanguage);

    private LocalizationService()
    {
        Apply(Preferences.Default.Get(LanguageKey, DefaultLanguage));
    }

    public static LocalizationService Instance { get; } = new();

    public event PropertyChangedEventHandler? PropertyChanged;

    public string Language => _culture.TwoLetterISOLanguageName;

    public string this[string key] => _resources.GetString(key, _culture) ?? key;

    public void SetLanguage(string language)
    {
        if (language == Language)
            return;

        Preferences.Default.Set(LanguageKey, language);
        Apply(language);

        // null обновляет все привязки, включая индексатор
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(null));
        WeakReferenceMessenger.Default.Send(new LanguageChangedMessage());
    }

    private void Apply(string language)
    {
        _culture = CultureInfo.GetCultureInfo(language);
        CultureInfo.CurrentCulture = _culture;
        CultureInfo.CurrentUICulture = _culture;
        CultureInfo.DefaultThreadCurrentCulture = _culture;
        CultureInfo.DefaultThreadCurrentUICulture = _culture;
    }
}
