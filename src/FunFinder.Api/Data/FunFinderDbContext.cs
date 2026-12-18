using FunFinder.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace FunFinder.Api.Data;

public class FunFinderDbContext(DbContextOptions<FunFinderDbContext> options) : DbContext(options)
{
    public DbSet<Item> Items => Set<Item>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Source> Sources => Set<Source>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        ArgumentNullException.ThrowIfNull(modelBuilder);

        modelBuilder.Entity<Category>(e =>
        {
            e.Property(c => c.Name).HasMaxLength(100);
            e.HasIndex(c => c.Name).IsUnique();
            e.HasOne<Category>().WithMany().HasForeignKey(c => c.ParentId);
        });

        modelBuilder.Entity<Source>(e =>
        {
            e.Property(s => s.Name).HasMaxLength(100);
            e.Property(s => s.Attribution).HasMaxLength(500);
            e.HasIndex(s => s.Name).IsUnique();
        });

        modelBuilder.Entity<Item>(e =>
        {
            e.Property(i => i.Title).HasMaxLength(300);
            e.Property(i => i.Description).HasMaxLength(4000);
            e.Property(i => i.Address).HasMaxLength(500);
            e.Property(i => i.VenueName).HasMaxLength(300);
            e.Property(i => i.OpeningHours).HasMaxLength(500);
            e.Property(i => i.TimeZoneId).HasMaxLength(64);
            e.Property(i => i.SourceUrl).HasMaxLength(2000);
            e.Property(i => i.SourceExternalId).HasMaxLength(200);
            e.Property(i => i.Location).HasColumnType("geography");
            e.Property(i => i.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(i => i.Status).HasConversion<string>().HasMaxLength(20);
            e.HasOne(i => i.Category).WithMany().HasForeignKey(i => i.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(i => i.Source).WithMany().HasForeignKey(i => i.SourceId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(i => new { i.StartsAt, i.EndsAt });
            e.HasIndex(i => new { i.SourceId, i.SourceExternalId }).IsUnique().HasFilter("[SourceExternalId] IS NOT NULL");
            e.HasIndex(i => new { i.Status, i.Type });
        });
    }
}
