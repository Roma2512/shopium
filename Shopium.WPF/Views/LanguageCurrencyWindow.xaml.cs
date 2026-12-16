using System.Windows;
using System.Windows.Input;
using Shopium.WPF.Localization;
using Shopium.WPF.Services;

namespace Shopium.WPF.Views
{
    public partial class LanguageCurrencyWindow : Window
    {
        public LanguageCurrencyWindow()
        {
            InitializeComponent();

            LanguageCombo.ItemsSource = LocalizationManager.Instance.Languages;
            LanguageCombo.DisplayMemberPath = "Name";
            LanguageCombo.SelectedValuePath = "Code";
            LanguageCombo.SelectedValue = LocalizationManager.Instance.CurrentLanguage;

            CurrencyCombo.ItemsSource = CurrencyManager.Instance.Currencies;
            CurrencyCombo.DisplayMemberPath = "Name";
            CurrencyCombo.SelectedValuePath = "Code";
            CurrencyCombo.SelectedValue = CurrencyManager.Instance.CurrentCode;
        }

        private void Save_Click(object sender, RoutedEventArgs e)
        {
            var lang = LanguageCombo.SelectedValue as string;
            var cur = CurrencyCombo.SelectedValue as string;
            bool changed = false;

            if (!string.IsNullOrEmpty(lang) && lang != LocalizationManager.Instance.CurrentLanguage)
            { LocalizationManager.Instance.SetLanguage(lang); changed = true; }

            if (!string.IsNullOrEmpty(cur) && cur != CurrencyManager.Instance.CurrentCode)
            { CurrencyManager.Instance.SetCurrency(cur); changed = true; }

            if (!changed)
                SettingsStore.Save(LocalizationManager.Instance.CurrentLanguage, CurrencyManager.Instance.CurrentCode);

            DialogResult = true;
            Close();
        }

        private void Close_Click(object sender, RoutedEventArgs e) => Close();

        private void Header_MouseLeftButtonDown(object sender, MouseButtonEventArgs e)
        {
            if (e.LeftButton == MouseButtonState.Pressed) DragMove();
        }
    }
}