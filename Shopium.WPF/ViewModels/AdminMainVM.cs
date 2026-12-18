using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.ViewModels
{
    public class AdminMainVM:VM
    {
        
        #region Commands
        public ButtonCommand RunSearchCommand
        { get => new ButtonCommand((a) =>
            {

            });
        }
        #endregion

        #region Getters
        private string _runSearshText;
        public string RunSearchText { get => _runSearshText;
            set {  }
        }
        #endregion

        #region Constructor
        public AdminMainVM() { }
        #endregion
    }
}
