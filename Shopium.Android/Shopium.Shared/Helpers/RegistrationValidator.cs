namespace Shopium.Helpers;

public static class RegistrationValidator
{
    public static string? Validate(string password, string passwordRepeat, params string[] requiredFields)
    {
        if (requiredFields.Append(password).Append(passwordRepeat).Any(string.IsNullOrWhiteSpace))
            return "ErrorEmptyFields";

        return password == passwordRepeat ? null : "ErrorPasswordMismatch";
    }

    public static string? ValidateUsername(string username)
    {
        var name = username.Trim();
        if (name.Length is < 2 or > 32)
            return "ErrorUsernameLength";

        return name.Contains('@') ? "ErrorUsernameHasAt" : null;
    }
}