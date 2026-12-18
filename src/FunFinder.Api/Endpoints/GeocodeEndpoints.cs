using FunFinder.Api.Search;

namespace FunFinder.Api.Endpoints;

internal static partial class GeocodeLog
{
    [LoggerMessage(Level = LogLevel.Warning, Message = "Geocoding provider request failed")]
    public static partial void ProviderFailed(ILogger logger);
}

public static class GeocodeEndpoints
{
    public const int MaxQueryLength = 200;

    public static IEndpointRouteBuilder MapGeocodeEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/geocode", async (string? q, IGeocoder geocoder, ILogger<IGeocoder> logger, CancellationToken ct) =>
        {
            var query = q?.Trim();
            if (string.IsNullOrEmpty(query) || query.Length > MaxQueryLength)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["q"] = [$"q is required and may be at most {MaxQueryLength} characters."],
                });
            }

            try
            {
                return Results.Ok(await geocoder.SearchAsync(query, ct));
            }
            catch (HttpRequestException)
            {
                GeocodeLog.ProviderFailed(logger);
                return Results.Problem(statusCode: StatusCodes.Status502BadGateway, title: "The place lookup service is unavailable.");
            }
        }).WithName("Geocode");
        return app;
    }
}
