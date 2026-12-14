namespace Shopium.Helpers;

public static class RegistrationValidator
{
    // Возвращает ключ строки с ошибкой или null, если всё заполнено верно
    public static string? Validate(string password, string passwordRepeat, params string[] requiredFields)
    {
        if (requiredFields.Append(password).Append(passwordRepeat).Any(string.IsNullOrWhiteSpace))
            return "ErrorEmptyFields";

        return password == passwordRepeat ? null : "ErrorPasswordMismatch";
    }
}
