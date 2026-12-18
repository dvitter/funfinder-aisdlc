using System.Globalization;

namespace FunFinder.Api.Search;

public enum OpenStatus { Open, Closed, Unknown }

/// <summary>
/// Parses a conservative subset of the OSM opening_hours syntax, e.g.
/// "Mo-Fr 09:00-17:00; Sa 10:00-14:00". Null or empty means always open.
/// Anything that cannot be parsed is reported as <see cref="OpenStatus.Unknown"/>.
/// </summary>
public static class OpeningHours
{
    private static readonly string[] DayCodes = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

    private sealed record Interval(DayOfWeek Day, TimeSpan Open, TimeSpan Close);

    public static OpenStatus Check(string? hours, string? timeZoneId, DateTimeOffset from, DateTimeOffset to)
    {
        if (string.IsNullOrWhiteSpace(hours))
        {
            return OpenStatus.Open;
        }

        var intervals = Parse(hours);
        if (intervals is null)
        {
            return OpenStatus.Unknown;
        }

        var tz = ResolveZone(timeZoneId);
        if (tz is null)
        {
            return OpenStatus.Unknown;
        }

        var localFrom = TimeZoneInfo.ConvertTime(from, tz);
        var localTo = TimeZoneInfo.ConvertTime(to, tz);

        // Look one day back so intervals that run past midnight are considered.
        for (var date = localFrom.Date.AddDays(-1); date <= localTo.Date; date = date.AddDays(1))
        {
            foreach (var interval in intervals.Where(i => i.Day == date.DayOfWeek))
            {
                var start = date + interval.Open;
                var end = interval.Close > interval.Open ? date + interval.Close : date.AddDays(1) + interval.Close;
                if (start <= localTo.DateTime && end >= localFrom.DateTime)
                {
                    return OpenStatus.Open;
                }
            }
        }

        return OpenStatus.Closed;
    }

    private static List<Interval>? Parse(string hours)
    {
        var result = new List<Interval>();
        foreach (var rule in hours.Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var parts = rule.Split(' ', 2, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            if (parts.Length != 2)
            {
                return null;
            }

            var days = ParseDays(parts[0]);
            if (days is null)
            {
                return null;
            }

            foreach (var range in parts[1].Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                var times = range.Split('-');
                if (times.Length != 2
                    || !TimeSpan.TryParseExact(times[0], "h\\:mm", CultureInfo.InvariantCulture, out var open)
                    || !TimeSpan.TryParseExact(times[1], "h\\:mm", CultureInfo.InvariantCulture, out var close))
                {
                    return null;
                }

                result.AddRange(days.Select(d => new Interval(d, open, close)));
            }
        }

        return result.Count == 0 ? null : result;
    }

    private static List<DayOfWeek>? ParseDays(string spec)
    {
        var days = new List<DayOfWeek>();
        foreach (var token in spec.Split(',', StringSplitOptions.RemoveEmptyEntries))
        {
            var bounds = token.Split('-');
            var first = Array.IndexOf(DayCodes, bounds[0]);
            var last = bounds.Length == 2 ? Array.IndexOf(DayCodes, bounds[1]) : first;
            if (bounds.Length > 2 || first < 0 || last < 0)
            {
                return null;
            }

            for (var i = first; ; i = (i + 1) % 7)
            {
                days.Add(ToDayOfWeek(i));
                if (i == last)
                {
                    break;
                }
            }
        }

        return days;
    }

    private static DayOfWeek ToDayOfWeek(int index) => index == 6 ? DayOfWeek.Sunday : (DayOfWeek)(index + 1);

    private static TimeZoneInfo? ResolveZone(string? id)
    {
        if (string.IsNullOrEmpty(id))
        {
            return null;
        }

        return TimeZoneInfo.TryFindSystemTimeZoneById(id, out var tz) ? tz : null;
    }
}
