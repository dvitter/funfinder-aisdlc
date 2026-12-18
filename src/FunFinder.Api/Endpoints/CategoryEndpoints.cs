using FunFinder.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace FunFinder.Api.Endpoints;

public sealed record CategoryDto(int Id, string Name);

public static class CategoryEndpoints
{
    public static IEndpointRouteBuilder MapCategoryEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/categories", async (FunFinderDbContext db, CancellationToken ct) =>
            await db.Categories.AsNoTracking().OrderBy(c => c.Name).Select(c => new CategoryDto(c.Id, c.Name)).ToListAsync(ct))
            .WithName("GetCategories");
        return app;
    }
}
