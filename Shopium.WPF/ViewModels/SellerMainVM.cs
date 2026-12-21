using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Input;

namespace Shopium.WPF.ViewModels
{
    public class SellerMainVM:VM
    {
        #region Privates

        #endregion

        #region Getters

        #endregion

        #region Commands
        public ICommand Command { get; }
        #endregion

        #region Funcs
        private void CommandFunc(object a)
        {

        }
        #endregion

        #region Constructor
        public SellerMainVM()
        {
            Command = new ButtonCommand(CommandFunc);

        }
        #endregion
    }
}
