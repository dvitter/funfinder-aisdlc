namespace FunFinder.Api.Ranking;

/// <summary>Weights for the baseline score. Configuration, not magic numbers.</summary>
public sealed record RankingWeights(double Time = 0.4, double Distance = 0.35, double Popularity = 0.25);

/// <summary>What the ranker knows about one candidate. No EF Core or HTTP types here.</summary>
public sealed record RankCandidate(
    bool IsEvent,
    DateTimeOffset? StartsAt,
    double DistanceMiles,
    double Popularity,
    bool HoursUnknown);

/// <summary>Pure, deterministic baseline ranker (anonymous results): time fit, proximity, popularity.</summary>
public static class Ranker
{
    public static double Score(RankCandidate c, DateTimeOffset from, DateTimeOffset to, double radiusMiles, RankingWeights weights)
    {
        ArgumentNullException.ThrowIfNull(c);
        ArgumentNullException.ThrowIfNull(weights);

        var proximity = radiusMiles <= 0 ? 0 : Clamp01(1 - (c.DistanceMiles / radiusMiles));
        var popularity = Clamp01(c.Popularity);
        return (weights.Time * TimeFit(c, from, to)) + (weights.Distance * proximity) + (weights.Popularity * popularity);
    }

    /// <summary>1.0 = starts right at the beginning of the window; falls to 0.3 at its end.</summary>
    public static double TimeFit(RankCandidate c, DateTimeOffset from, DateTimeOffset to)
    {
        if (!c.IsEvent)
        {
            return c.HoursUnknown ? 0.5 : 0.7;
        }

        if (c.StartsAt is not { } start || start <= from)
        {
            return 0.8; // already under way when the window opens
        }

        var span = (to - from).TotalSeconds;
        if (span <= 0)
        {
            return 1;
        }

        var offset = Clamp01((start - from).TotalSeconds / span);
        return 1 - (0.7 * offset);
    }

    private static double Clamp01(double v) => Math.Min(1, Math.Max(0, v));
}
