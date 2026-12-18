using FunFinder.Api.Search;

namespace FunFinder.Api.Tests.Unit;

public class OpeningHoursTests
{
    private const string Chicago = "America/Chicago";

    // 2026-06-10 is a Wednesday. 15:00Z = 10:00 CDT.
    private static readonly DateTimeOffset Wed10 = new(2026, 6, 10, 15, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Null_hours_are_always_open() =>
        Assert.Equal(OpenStatus.Open, OpeningHours.Check(null, null, Wed10, Wed10.AddHours(1)));

    [Theory]
    [InlineData("Mo-Fr 09:00-17:00", OpenStatus.Open)]
    [InlineData("Mo-Fr 11:00-17:00", OpenStatus.Open)]      // opens during the window
    [InlineData("Mo-Fr 06:00-10:00", OpenStatus.Open)]      // closes exactly as the window starts
    [InlineData("Mo-Fr 18:00-22:00", OpenStatus.Closed)]
    [InlineData("Sa-Su 09:00-17:00", OpenStatus.Closed)]
    [InlineData("Mo,We,Fr 09:00-12:00,13:00-17:00", OpenStatus.Open)]
    [InlineData("Mo-Su 00:00-24:00", OpenStatus.Unknown)]   // 24:00 not supported: unknown, not wrongly closed
    [InlineData("by appointment", OpenStatus.Unknown)]
    [InlineData("Xx 09:00-17:00", OpenStatus.Unknown)]
    public void Window_is_checked_against_local_hours(string hours, OpenStatus expected) =>
        Assert.Equal(expected, OpeningHours.Check(hours, Chicago, Wed10, Wed10.AddHours(2)));

    [Fact]
    public void Hours_that_run_past_midnight_cover_the_next_morning()
    {
        // Tuesday 22:00 to Wednesday 02:00 local; window is Wednesday 00:30-01:30 local (05:30Z-06:30Z... CDT = UTC-5).
        var from = new DateTimeOffset(2026, 6, 10, 5, 30, 0, TimeSpan.Zero);
        Assert.Equal(OpenStatus.Open, OpeningHours.Check("Tu 22:00-02:00", Chicago, from, from.AddHours(1)));
    }

    [Fact]
    public void Missing_or_unknown_time_zone_is_unknown()
    {
        Assert.Equal(OpenStatus.Unknown, OpeningHours.Check("Mo-Fr 09:00-17:00", null, Wed10, Wed10.AddHours(1)));
        Assert.Equal(OpenStatus.Unknown, OpeningHours.Check("Mo-Fr 09:00-17:00", "Not/AZone", Wed10, Wed10.AddHours(1)));
    }

    [Fact]
    public void Wrap_around_day_ranges_work() =>
        Assert.Equal(OpenStatus.Open, OpeningHours.Check("Sa-Mo 09:00-17:00", Chicago, Wed10.AddDays(-2), Wed10.AddDays(-2).AddHours(1)));
}
