namespace Shopium.Services;

public enum ServiceError
{
    InvalidCredentials,
    UsernameTaken,
    SessionExpired,
    NotFound,
    Network
}

public class ServiceException(ServiceError error) : Exception(error.ToString())
{
    public ServiceError Error { get; } = error;
}
