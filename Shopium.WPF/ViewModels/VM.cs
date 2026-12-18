using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.ViewModels
{
    public abstract class VM : INotifyPropertyChanged
    {
        public event PropertyChangedEventHandler? PropertyChanged;
        public void Notify(string s) { PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(s)); }
    }
}
