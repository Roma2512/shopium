using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Localization;

public sealed class LocalizedString : INotifyPropertyChanged
{
    private readonly string _key;
    public LocalizedString(string key)
    {
        _key = key;
        LocalizationManager.Instance.Register(this);
    }
    public string Value => LocalizationManager.Instance[_key];
    public event PropertyChangedEventHandler PropertyChanged;
    internal void Refresh() => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Value)));
}