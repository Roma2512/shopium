using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Messaging;
using Shopium.Services;

namespace Shopium.ViewModels;

public abstract partial class BaseViewModel : ObservableObject
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsNotBusy))]
    private bool _isBusy;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(ErrorMessage))]
    [NotifyPropertyChangedFor(nameof(HasError))]
    private string? _errorKey;

    protected BaseViewModel()
    {
        WeakReferenceMessenger.Default.Register<BaseViewModel, LanguageChangedMessage>(
            this, static (viewModel, _) => viewModel.OnLanguageChanged());
    }

    public bool IsNotBusy => !IsBusy;
    public bool HasError => ErrorKey is not null;
    public string? ErrorMessage => ErrorKey is null ? null : LocalizationService.Instance[ErrorKey];

    protected virtual void OnLanguageChanged() => OnPropertyChanged(nameof(ErrorMessage));

    protected async Task RunAsync(Func<Task> action)
    {
        if (IsBusy)
            return;

        IsBusy = true;
        ErrorKey = null;
        try
        {
            await action();
        }
        catch (ServiceException ex)
        {
            ErrorKey = $"Error{ex.Error}";
        }
        finally
        {
            IsBusy = false;
        }
    }
}
