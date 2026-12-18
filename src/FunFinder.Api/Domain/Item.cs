using NetTopologySuite.Geometries;

namespace FunFinder.Api.Domain;

public class Item
{
    public int Id { get; set; }
    public ItemType Type { get; set; }
    public required string Title { get; set; }
    public string? Description { get; set; }
    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    /// <summary>WGS84 point (SRID 4326), X = longitude, Y = latitude.</summary>
    public required Point Location { get; set; }
    public string? Address { get; set; }
    public string? VenueName { get; set; }

    /// <summary>Events only: start and end instants (UTC). EndsAt may be null (treated as open-ended for a short default duration).</summary>
    public DateTimeOffset? StartsAt { get; set; }
    public DateTimeOffset? EndsAt { get; set; }

    /// <summary>Sights only: weekly hours such as "Mo-Fr 09:00-17:00; Sa 10:00-14:00". Null means always open.</summary>
    public string? OpeningHours { get; set; }

    /// <summary>IANA time zone used to interpret <see cref="OpeningHours"/>.</summary>
    public string? TimeZoneId { get; set; }

    /// <summary>General popularity, 0 to 1.</summary>
    public double Popularity { get; set; }

    public int SourceId { get; set; }
    public Source? Source { get; set; }
    public string? SourceUrl { get; set; }
    public string? SourceExternalId { get; set; }

    public ItemStatus Status { get; set; } = ItemStatus.Approved;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
