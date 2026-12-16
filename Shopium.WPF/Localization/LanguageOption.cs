using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Localization;

public sealed class LanguageOption
{
    public LanguageOption(string code, string name) { Code = code; Name = name; }
    public string Code { get; }
    public string Name { get; } // названия языков — всегда родные: Русский, English
}