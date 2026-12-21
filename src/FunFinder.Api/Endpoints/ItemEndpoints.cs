using FunFinder.Api.Data;
using FunFinder.Api.Domain;
using FunFinder.Api.Search;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FunFinder.Api.Endpoints;

public sealed record ItemDetail(
    int Id,
    string Type,
    string Title,
    string? Description,
    int CategoryId,
    string Category,
    double Lat,
    double Lng,
    string? VenueName,
    string? Address,
    DateTimeOffset? StartsAt,
    DateTimeOffset? EndsAt,
    string? OpeningHours,
    string? TimeZoneId,
    string? SourceName,
    string? SourceAttribution,
    string? SourceUrl);

public static class ItemEndpoints
{
    public const int MaxWindowDays = 31;
    public const double DefaultRadiusMiles = 25;

    public static IEndpointRouteBuilder MapItemEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/items", SearchAsync).WithName("SearchItems");
        app.MapGet("/api/items/{id:int}", GetByIdAsync).WithName("GetItem");
        return app;
    }

    private static async Task<IResult> SearchAsync(
        ItemSearch search,
        TimeProvider clock,
        double? lat,
        double? lng,
        double? radiusMiles,
        DateTimeOffset? from,
        DateTimeOffset? to,
        [FromQuery] int[]? categories,
        int? page,
        int? pageSize,
        CancellationToken ct)
    {
        var errors = new Dictionary<string, string[]>();
        if (lat is null or < -90 or > 90)
        {
            errors["lat"] = ["lat is required and must be between -90 and 90."];
        }

        if (lng is null or < -180 or > 180)
        {
            errors["lng"] = ["lng is required and must be between -180 and 180."];
        }

        var radius = radiusMiles ?? DefaultRadiusMiles;
        if (radius is < 1 or > 100)
        {
            errors["radiusMiles"] = ["radiusMiles must be between 1 and 100."];
        }

        var start = from ?? clock.GetUtcNow();
        var end = to ?? start.AddHours(24);
        if (end <= start)
        {
            errors["to"] = ["to must be after from."];
        }
        else if ((end - start).TotalDays > MaxWindowDays)
        {
            errors["to"] = [$"The time window may not exceed {MaxWindowDays} days."];
        }

        var pageNumber = page ?? 1;
        if (pageNumber < 1)
        {
            errors["page"] = ["page must be 1 or greater."];
        }

        var size = pageSize ?? 20;
        if (size is < 1 or > 50)
        {
            errors["pageSize"] = ["pageSize must be between 1 and 50."];
        }

        if (errors.Count > 0)
        {
            return Results.ValidationProblem(errors);
        }

        var result = await search.SearchAsync(
            new SearchQuery(lat!.Value, lng!.Value, radius, start, end, categories ?? [], pageNumber, size), ct);
        return Results.Ok(result);
    }

    private static async Task<IResult> GetByIdAsync(int id, FunFinderDbContext db, CancellationToken ct)
    {
        var item = await db.Items.AsNoTracking()
            .Where(i => i.Id == id && i.Status == ItemStatus.Approved)
            .Select(i => new ItemDetail(
                i.Id, i.Type.ToString(), i.Title, i.Description, i.CategoryId, i.Category!.Name,
                i.Location.Y, i.Location.X, i.VenueName, i.Address, i.StartsAt, i.EndsAt, i.OpeningHours,
                i.TimeZoneId, i.Source!.Name, i.Source.Attribution, i.SourceUrl))
            .FirstOrDefaultAsync(ct);
        return item is null ? Results.NotFound() : Results.Ok(item);
    }
}
