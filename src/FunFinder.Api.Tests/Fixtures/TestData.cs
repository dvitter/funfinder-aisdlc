using FunFinder.Api.Data;
using FunFinder.Api.Domain;

namespace FunFinder.Api.Tests.Fixtures;

public static class TestData
{
    public const string Chicago = "America/Chicago";

    public static void Seed(FunFinderDbContext db)
    {
        SeedData.SeedCategoriesAsync(db).GetAwaiter().GetResult();
        var music = db.Categories.Single(c => c.Name == "Music & concerts");
        var food = db.Categories.Single(c => c.Name == "Food & drink");
        var source = new Source { Name = "Test source", Kind = SourceKind.Api, Attribution = "Test attribution", TermsReviewed = true };
        db.Sources.Add(source);

        var now = ApiFactory.Now;

        Item Event(string title, double latOffset, double startH, double endH, Category? cat = null, ItemStatus status = ItemStatus.Approved) => new()
        {
            Type = ItemType.Event,
            Title = title,
            Category = cat ?? music,
            Source = source,
            Status = status,
            Location = SeedData.Point(ApiFactory.OriginLat + latOffset, ApiFactory.OriginLng),
            StartsAt = now.AddHours(startH),
            EndsAt = now.AddHours(endH),
            Popularity = 0.5,
            SourceUrl = "https://example.com/e",
        };
        Item Sight(string title, string? hours, string? tz, double latOffset = 0.01) => new()
        {
            Type = ItemType.Sight,
            Title = title,
            Category = food,
            Source = source,
            OpeningHours = hours,
            TimeZoneId = tz,
            Location = SeedData.Point(ApiFactory.OriginLat + latOffset, ApiFactory.OriginLng),
            Popularity = 0.5,
            SourceUrl = "https://example.com/s",
        };

        // The test window is now .. now+4h.
        db.Items.AddRange(
            Event("E in window", 0.01, 1, 2),
            Event("E ended before", 0.01, -3, -1),
            Event("E starts after", 0.01, 4.01, 6),
            Event("E starts exactly at end", 0.01, 4, 5),
            Event("E in progress", 0.01, -1, 1),
            Event("E inside radius", 0.085, 1, 2),
            Event("E outside radius", 0.095, 1, 2),
            Event("E at 20 miles", 0.29, 1, 2),
            Event("E at 30 miles", 0.435, 1, 2),
            Event("E food", 0.01, 1, 2, food),
            Event("E hidden", 0.01, 1, 2, status: ItemStatus.Hidden),
            Event("E pending", 0.01, 1, 2, status: ItemStatus.Pending),
            Sight("S always open", null, null),
            Sight("S open weekdays", "Mo-Fr 09:00-17:00", Chicago),
            Sight("S closed evenings", "Mo-Fr 18:00-22:00", Chicago),
            Sight("S closed weekends", "Sa-Su 10:00-12:00", Chicago),
            Sight("S unparseable hours", "by appointment", Chicago),
            Sight("S hours without zone", "Mo-Fr 09:00-17:00", null),
            Sight("S outside radius", null, null, 0.095));
        db.SaveChanges();
    }
}
