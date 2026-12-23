using CommunityToolkit.Maui;
using Shopium.Services;
using Shopium.ViewModels;
using Shopium.Views.Auth;
using Shopium.Views.Customer;
using Shopium.Views.Shared;
using Microsoft.Extensions.Logging;

namespace Shopium;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder
            .UseMauiApp<App>()
            .UseMauiCommunityToolkit();

#if DEBUG
        builder.Logging.AddDebug();
#endif

        builder.Services
            .AddDataServices()
            .AddAppServices()
            .AddScreens();

        return builder.Build();
    }

    private static IServiceCollection AddDataServices(this IServiceCollection services) => services
        .AddSingleton<IReviewService, ApiReviewService>()
        .AddSingleton<ApiClient>()
        .AddSingleton<IAuthService, ApiAuthService>()
        .AddSingleton<ICategoryService, ApiCategoryService>()
        .AddSingleton<IProductService, ApiProductService>()
        .AddSingleton<ICartService, ApiCartService>()
        .AddSingleton<IOrderService, ApiOrderService>();

    private static IServiceCollection AddAppServices(this IServiceCollection services) => services
        .AddSingleton(SecureStorage.Default)
        .AddSingleton<SessionService>()
        .AddSingleton<INavigator, Navigator>();

    private static IServiceCollection AddScreens(this IServiceCollection services) => services
        .AddTransient<WelcomePage>().AddTransient<WelcomeViewModel>()
        .AddTransient<LoginPage>().AddTransient<LoginViewModel>()
        .AddTransient<CustomerRegisterPage>().AddTransient<CustomerRegisterViewModel>()
        .AddTransient<HomePage>().AddTransient<HomeViewModel>()
        .AddTransient<CatalogPage>().AddTransient<CatalogViewModel>()
        .AddTransient<CategoryPage>().AddTransient<CategoryViewModel>()
        .AddTransient<ProductDetailsPage>().AddTransient<ProductDetailsViewModel>()
        .AddTransient<CartPage>().AddTransient<CartViewModel>()
        .AddTransient<CheckoutPage>().AddTransient<CheckoutViewModel>()
        .AddTransient<OrderHistoryPage>().AddTransient<OrderHistoryViewModel>()
        .AddTransient<ProfilePage>().AddTransient<ProfileViewModel>()
        .AddTransient<SettingsPage>().AddTransient<SettingsViewModel>();
}