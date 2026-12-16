using Shopium.WPF.Localization;
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Services;
public sealed class CurrencyOption : INotifyPropertyChanged
{
    public CurrencyOption(string code, string symbol, decimal rublesPerUnit)
    { Code = code; Symbol = symbol; RublesPerUnit = rublesPerUnit; }

    public string Code { get; }
    public string Symbol { get; }
    public decimal RublesPerUnit { get; } // TODO: подставлять актуальный курс (ЦБ/API)

    public string Name
    {
        get
        {
            var loc = LocalizationManager.Instance; // во время инициализации может быть null
            return loc != null ? loc["Currency_" + Code] : Code;
        }
    }

    public event PropertyChangedEventHandler PropertyChanged;
    internal void RaiseName() => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Name)));
}