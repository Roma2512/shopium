using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Data;
using System.Windows.Markup;

namespace Shopium.WPF.Localization;

public sealed class LocExtension : MarkupExtension
{
    public LocExtension() { }
    public LocExtension(string key) { Key = key; }

    public string Key { get; set; }

    public override object ProvideValue(IServiceProvider serviceProvider)
    {
        var target = serviceProvider?.GetService(typeof(IProvideValueTarget)) as IProvideValueTarget;
        if (target == null)
            return LocalizationManager.Instance[Key];
        if (target.TargetProperty != null && !(target.TargetProperty is DependencyProperty))
            return LocalizationManager.Instance[Key];

        // Биндинг на простой путь "Value" — без индексеров и кавычек в Path.
        var binding = new Binding(nameof(LocalizedString.Value))
        {
            Source = new LocalizedString(Key),
            Mode = BindingMode.OneWay,
            FallbackValue = Key,
        };
        return binding.ProvideValue(serviceProvider);
    }
}