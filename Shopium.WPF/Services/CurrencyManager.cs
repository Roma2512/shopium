using Shopium.WPF.Localization;
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Services;

public sealed class CurrencyManager : INotifyPropertyChanged
{
    public static CurrencyManager Instance { get; } = new CurrencyManager();

    public IReadOnlyList<CurrencyOption> Currencies { get; } = new List<CurrencyOption>
        {
            new CurrencyOption("RUB", "₽", 1m),
            new CurrencyOption("USD", "$", 92.50m),
            new CurrencyOption("EUR", "€", 100.20m),
        };

    public string CurrentCode { get; private set; }

    private CurrencyManager()
    {
        var saved = SettingsStore.Load();
        CurrentCode = string.IsNullOrEmpty(saved.Currency) ? "RUB" : saved.Currency;
    }

    public void SetCurrency(string code)
    {
        if (string.IsNullOrEmpty(code) || code == CurrentCode) return;
        CurrentCode = code;
        OnPropertyChanged(nameof(CurrentCode));
        SettingsStore.Save(LocalizationManager.Instance.CurrentLanguage, code);
    }

    public void RefreshNames()
    {
        foreach (var c in Currencies) c.RaiseName();
    }

    public string Format(decimal priceInRubles)
    {
        var cur = Find(CurrentCode) ?? Find("RUB");
        var culture = new CultureInfo(LocalizationManager.Instance.CurrentLanguage == "en" ? "en-US" : "ru-RU");
        var value = priceInRubles / cur.RublesPerUnit;
        var text = value.ToString("N2", culture);
        return cur.Code == "RUB" ? text + " " + cur.Symbol : cur.Symbol + text;
    }

    private CurrencyOption Find(string code)
    {
        foreach (var c in Currencies) if (c.Code == code) return c;
        return null;
    }

    public event PropertyChangedEventHandler PropertyChanged;
    private void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
}