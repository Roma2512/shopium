using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Input;

namespace Shopium.WPF.ViewModels
{
    public class ButtonCommand : ICommand
    {
        public event EventHandler? CanExecuteChanged;
        private Action<object> a;
        public ButtonCommand(Action<object> action)
        {
            a = action;
        }
        public bool CanExecute(object? parameter)
        {
            return true;
        }

        public void Execute(object? parameter)
        {
            a(parameter);
        }
    }
}
