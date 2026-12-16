using Newtonsoft.Json;
using Shopium.WPF.Services;
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.Serialization.Json;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Data;

namespace Shopium.WPF.Localization;

public sealed class LocalizationManager : INotifyPropertyChanged
{
    #region Notify
    public event PropertyChangedEventHandler? PropertyChanged;
    private void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    #endregion

    #region Private
    private readonly List<WeakReference<LocalizedString>> _watchers = new();
    private Dictionary<string, string> _strings = new();
    #endregion

    #region S/Getters
    public static LocalizationManager Instance { get; } = new();

    public IReadOnlyList<LanguageOption> Languages { get; } = new List<LanguageOption>
        {
            new LanguageOption("ru", "Русский"),
            new LanguageOption("en", "English"),
        };
    public string CurrentLanguage { get; private set; }
    #endregion

    public string this[string key]
    {
        get
        {
            if (_strings.TryGetValue(key, out var v)) return v;
            return Defaults.TryGetValue(key, out var d) ? d : key;
        }
    }

    internal void Register(LocalizedString watcher)
    {
        lock (_watchers) _watchers.Add(new WeakReference<LocalizedString>(watcher));
    }

    private void NotifyWatchers()
    {
        lock (_watchers)
        {
            for (int i = _watchers.Count - 1; i >= 0; i--)
            {
                if (_watchers[i].TryGetTarget(out var w)) w.Refresh();
                else _watchers.RemoveAt(i);
            }
        }
    }

    private LocalizationManager()
    {
        string lang = null;
        try { lang = SettingsStore.Load().Language; } catch { }
        if (string.IsNullOrEmpty(lang))
            lang = CultureInfo.CurrentUICulture.Name.StartsWith("ru", StringComparison.OrdinalIgnoreCase) ? "ru" : "en";
        try { Apply(lang, false); }
        catch { CurrentLanguage = lang; _strings = new(); }
    }

    public void SetLanguage(string code) => Apply(code, true);

    private void Apply(string code, bool persist)
    {
        Dictionary<string, string> loaded = null;
        try { loaded = LoadFile(code); } catch { }
        _strings = loaded ?? new();
        CurrentLanguage = code;
        try { Thread.CurrentThread.CurrentUICulture = new CultureInfo(code == "en" ? "en-US" : "ru-RU"); } catch { }

        OnPropertyChanged(Binding.IndexerName);
        OnPropertyChanged(nameof(CurrentLanguage));
        NotifyWatchers();
        try { CurrencyManager.Instance.RefreshNames(); } catch { }

        if (persist)
        {
            try { SettingsStore.Save(CurrentLanguage, CurrencyManager.Instance.CurrentCode); } catch { }
        }
    }

    private static Dictionary<string, string> LoadFile(string code)
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Lang", code + ".json");
        if (!File.Exists(path)) return null;
        using (var fs = File.OpenRead(path))
        {
            var ser = new DataContractJsonSerializer(typeof(Dictionary<string, string>));
            return ser.ReadObject(fs) as Dictionary<string, string>;
        }
    }

    #region Defaults
    private static readonly Dictionary<string, string> Defaults = new()
    {
        ["Header.Tagline"] = "Маркетплейс",
        ["Header.Refresh"] = "Обновить",
        ["Catalog.Title"] = "Каталог товаров",
        ["Menu.Profile"] = "Профиль",
        ["Menu.Settings"] = "Настройки",
        ["Menu.LanguageCurrency"] = "Язык и валюта",
        ["Menu.Logout"] = "Выход",
        ["Orders.Button"] = "Заказы",
        ["Orders.Title"] = "Заказы",
        ["Orders.Stub"] = "Раздел в разработке. Скоро здесь появится страница заказов.",
        ["Orders.Back"] = "Назад",
        ["Product.Stock"] = "Остаток:",
        ["Product.AddToCart"] = "В корзину",
        ["LangCurrency.Title"] = "Язык и валюта",
        ["LangCurrency.Description"] = "Настройте под себя, чтобы удобно выбирать товары. Ориентировочную стоимость покажем в выбранной валюте, а фактическую рассчитаем в рублях.",
        ["LangCurrency.Language"] = "Язык",
        ["LangCurrency.Currency"] = "Валюта",
        ["LangCurrency.Save"] = "Сохранить",
        ["Currency_RUB"] = "Российский рубль, RUB",
        ["Currency_USD"] = "Доллар США, USD",
        ["Currency_EUR"] = "Евро, EUR",
        ["Stub.NotImplemented"] = "Раздел в разработке",
        ["Cart.Title"] = "Корзина",
        ["Cart.Added"] = "Добавлено: {0}",
        ["Cart.Limit"] = "Доступный остаток исчерпан",
        ["Cart.Undo"] = "Отмена",
        ["Cart.Empty"] = "Корзина пуста",
        ["Cart.Total"] = "Итого",
        ["Cart.Remove"] = "Убрать из корзины",
    };
    #endregion
}