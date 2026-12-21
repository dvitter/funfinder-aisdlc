using FunFinder.Api.Data;
using FunFinder.Api.Domain;
using FunFinder.Api.Ranking;
using Microsoft.EntityFrameworkCore;

namespace FunFinder.Api.Search;

public sealed record SearchQuery(
    double Lat,
    double Lng,
    double RadiusMiles,
    DateTimeOffset From,
    DateTimeOffset To,
    IReadOnlyCollection<int> CategoryIds,
    int Page,
    int PageSize);

public sealed record ItemSummary(
    int Id,
    string Type,
    string Title,
    int CategoryId,
    string Category,
    double Lat,
    double Lng,
    string? VenueName,
    string? Address,
    DateTimeOffset? StartsAt,
    DateTimeOffset? EndsAt,
    string? OpeningHours,
    string? OpenStatus,
    double DistanceMiles,
    double Score,
    string? SourceName,
    string? SourceAttribution,
    string? SourceUrl);

/// <param name="Truncated">True when more than <see cref="ItemSearch.MaxCandidates"/> items matched, so only the nearest were ranked and <paramref name="Total"/> is a lower bound.</param>
public sealed record SearchResult(IReadOnlyList<ItemSummary> Items, int Page, int PageSize, int Total, bool Truncated);

public class ItemSearch(FunFinderDbContext db, RankingWeights weights)
{
    /// <summary>Upper bound on candidates pulled from SQL before ranking and paging.</summary>
    public const int MaxCandidates = 2000;

    public const double MetersPerMile = 1609.344;

    public async Task<SearchResult> SearchAsync(SearchQuery q, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(q);

        var origin = SeedData.Point(q.Lat, q.Lng);
        var radiusMeters = q.RadiusMiles * MetersPerMile;
        var from = q.From;
        var to = q.To;

        var query = db.Items.AsNoTracking()
            .Where(i => i.Status == ItemStatus.Approved)
            .Where(i => i.Location.Distance(origin) <= radiusMeters)
            .Where(i => i.Type == ItemType.Sight
                || (i.StartsAt != null && i.StartsAt <= to && (i.EndsAt ?? i.StartsAt) >= from));

        if (q.CategoryIds.Count > 0)
        {
            var ids = q.CategoryIds.ToList();
            query = query.Where(i => ids.Contains(i.CategoryId));
        }

        var rows = await query
            .OrderBy(i => i.Location.Distance(origin))
            .Take(MaxCandidates + 1)
            .Select(i => new
            {
                Item = i,
                CategoryName = i.Category!.Name,
                SourceName = i.Source!.Name,
                i.Source.Attribution,
                DistanceMeters = i.Location.Distance(origin),
            })
            .ToListAsync(ct);

        var truncated = rows.Count > MaxCandidates;
        if (truncated)
        {
            rows.RemoveAt(rows.Count - 1);
        }

        var ranked = new List<ItemSummary>(rows.Count);
        foreach (var r in rows)
        {
            var i = r.Item;
            string? openStatus = null;
            if (i.Type == ItemType.Sight)
            {
                var status = OpeningHours.Check(i.OpeningHours, i.TimeZoneId, from, to);
                if (status == OpenStatus.Closed)
                {
                    continue;
                }

                openStatus = status == OpenStatus.Open ? "open" : "unknown";
            }

            var miles = r.DistanceMeters / MetersPerMile;
            var score = Ranker.Score(
                new RankCandidate(i.Type == ItemType.Event, i.StartsAt, miles, i.Popularity, openStatus == "unknown"),
                from, to, q.RadiusMiles, weights);

            ranked.Add(new ItemSummary(
                i.Id, i.Type.ToString(), i.Title, i.CategoryId, r.CategoryName, i.Location.Y, i.Location.X,
                i.VenueName, i.Address, i.StartsAt, i.EndsAt, i.OpeningHours, openStatus,
                Math.Round(miles, 2), Math.Round(score, 4), r.SourceName, r.Attribution, i.SourceUrl));
        }

        var page = ranked
            .OrderByDescending(s => s.Score).ThenBy(s => s.DistanceMiles).ThenBy(s => s.Id)
            .Skip((q.Page - 1) * q.PageSize).Take(q.PageSize)
            .ToList();

        return new SearchResult(page, q.Page, q.PageSize, ranked.Count, truncated);
    }
}
