using FunFinder.Api.Domain;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;

namespace FunFinder.Api.Data;

public static class SeedData
{
    public static readonly string[] CategoryNames =
    [
        "Music & concerts", "Sports & outdoors", "Arts & culture", "Food & drink",
        "Family & kids", "Nightlife & social", "Community & learning", "Film & comedy",
    ];

    private static readonly GeometryFactory Factory = new(new PrecisionModel(), 4326);

    public static Point Point(double lat, double lng) => Factory.CreatePoint(new Coordinate(lng, lat));

    /// <summary>Always seeds the fixed category list (idempotent).</summary>
    public static async Task SeedCategoriesAsync(FunFinderDbContext db, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(db);
        var existing = await db.Categories.Select(c => c.Name).ToListAsync(ct);
        foreach (var name in CategoryNames.Except(existing))
        {
            db.Categories.Add(new Category { Name = name });
        }
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Development-only sample items around Chicago, New York and Austin.</summary>
    public static async Task SeedDevelopmentItemsAsync(FunFinderDbContext db, DateTimeOffset now, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(db);
        if (await db.Items.AnyAsync(ct))
        {
            return;
        }

        await SeedCategoriesAsync(db, ct);
        var cats = await db.Categories.ToDictionaryAsync(c => c.Name, c => c.Id, ct);
        var source = new Source { Name = "Sample data", Kind = SourceKind.Api, Attribution = "Sample data for development", TermsReviewed = true };
        db.Sources.Add(source);

        Item Ev(string title, string cat, double lat, double lng, double startHours, double durationHours, double pop, string venue) => new()
        {
            Type = ItemType.Event,
            Title = title,
            CategoryId = cats[cat],
            Location = Point(lat, lng),
            VenueName = venue,
            StartsAt = now.AddHours(startHours),
            EndsAt = now.AddHours(startHours + durationHours),
            Popularity = pop,
            Source = source,
            SourceUrl = "https://example.com/events",
            Description = $"{title} at {venue}.",
        };
        Item Sight(string title, string cat, double lat, double lng, string? hours, string tz, double pop) => new()
        {
            Type = ItemType.Sight,
            Title = title,
            CategoryId = cats[cat],
            Location = Point(lat, lng),
            OpeningHours = hours,
            TimeZoneId = tz,
            Popularity = pop,
            Source = source,
            SourceUrl = "https://example.com/sights",
            Description = $"{title}.",
        };

        db.Items.AddRange(
            Ev("Jazz Night at the Green Mill", "Music & concerts", 41.9690, -87.6597, 3, 3, 0.8, "Green Mill"),
            Ev("Lakefront Morning Run Club", "Sports & outdoors", 41.8827, -87.6126, 20, 1.5, 0.4, "Millennium Park"),
            Ev("Gallery Opening: Local Voices", "Arts & culture", 41.8916, -87.6244, 5, 2, 0.5, "River North Gallery"),
            Ev("Chicago Food Truck Social", "Food & drink", 41.8781, -87.6298, 26, 4, 0.7, "Daley Plaza"),
            Ev("Family Science Saturday", "Family & kids", 41.7906, -87.5830, 30, 3, 0.6, "Museum of Science and Industry"),
            Ev("Comedy Open Mic", "Film & comedy", 41.9295, -87.6532, 4, 2, 0.5, "Lincoln Lodge"),
            Ev("Rooftop Social Mixer", "Nightlife & social", 41.8857, -87.6325, 6, 4, 0.55, "Skyline Terrace"),
            Ev("Intro to Pottery Workshop", "Community & learning", 41.9100, -87.6770, 52, 2, 0.3, "Clay Studio"),
            Ev("Knicks Watch Party", "Sports & outdoors", 40.7505, -73.9934, 5, 3, 0.7, "Midtown Pub"),
            Ev("Austin Live Music Showcase", "Music & concerts", 30.2672, -97.7431, 4, 3, 0.85, "Mohawk"),
            Sight("Cloud Gate (The Bean)", "Arts & culture", 41.8827, -87.6233, null, "America/Chicago", 0.95),
            Sight("Art Institute of Chicago", "Arts & culture", 41.8796, -87.6237, "Mo-Su 11:00-17:00; Th 11:00-20:00", "America/Chicago", 0.9),
            Sight("Lincoln Park Conservatory", "Family & kids", 41.9255, -87.6354, "Mo-Su 09:00-17:00", "America/Chicago", 0.6),
            Sight("Navy Pier", "Family & kids", 41.8917, -87.6039, "Mo-Su 10:00-22:00", "America/Chicago", 0.85),
            Sight("Central Park", "Sports & outdoors", 40.7829, -73.9654, null, "America/New_York", 0.98),
            Sight("Zilker Park", "Sports & outdoors", 30.2669, -97.7729, "Mo-Su 05:00-22:00", "America/Chicago", 0.7));

        await db.SaveChangesAsync(ct);
    }
}
