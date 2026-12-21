<#
Loads data/seeding/dc-seed-data.csv into the FunFinder database only if Items is empty.
Never updates or deletes existing data. Use -DryRun to validate without writing.
#>
param(
    [switch]$DryRun,
    [string]$ConnectionString
)
$ErrorActionPreference = 'Stop'

$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$csvPath = Join-Path $repo 'data\seeding\dc-seed-data.csv'
if (-not (Test-Path $csvPath)) { throw "CSV not found: $csvPath" }

if (-not $ConnectionString) {
    $line = dotnet user-secrets list --project (Join-Path $repo 'src\FunFinder.Api') |
        Where-Object { $_ -like 'ConnectionStrings:DefaultConnection*' } | Select-Object -First 1
    if (-not $line) { throw 'ConnectionStrings:DefaultConnection not found in user-secrets. Pass -ConnectionString.' }
    $ConnectionString = ($line -split ' = ', 2)[1]
}

# ---- Parse and validate the CSV before touching the database ----
$validCats = 'Music & concerts','Sports & outdoors','Arts & culture','Food & drink','Family & kids','Nightlife & social','Community & learning','Film & comedy'
$inv = [Globalization.CultureInfo]::InvariantCulture
$rows = @(Import-Csv -Path $csvPath -Encoding UTF8)
if ($rows.Count -eq 0) { throw 'CSV has no rows.' }
$n = 0
foreach ($r in $rows) {
    $n++
    if ($r.Type -notin 'Event','Sight') { throw "Row ${n}: bad Type '$($r.Type)'" }
    if ($r.Category -notin $validCats) { throw "Row ${n}: unknown category '$($r.Category)'" }
    if ($r.Status -notin 'Pending','Approved','Rejected','Hidden','Expired') { throw "Row ${n}: bad Status '$($r.Status)'" }
    [void][double]::Parse($r.Latitude, $inv); [void][double]::Parse($r.Longitude, $inv); [void][double]::Parse($r.Popularity, $inv)
    foreach ($c in 'StartsAt','EndsAt') {
        if ($r.$c) { [void][DateTimeOffset]::Parse($r.$c, $inv, [Globalization.DateTimeStyles]::AssumeUniversal) }
    }
}
$sourceName = ($rows | Select-Object -ExpandProperty Source -Unique)
if (@($sourceName).Count -ne 1) { throw 'CSV must contain exactly one Source name.' }

function Get-Db($conn) { $b = New-Object System.Data.SqlClient.SqlConnectionStringBuilder($conn); "$($b.DataSource) / $($b.InitialCatalog)" }
Write-Host "Target: $(Get-Db $ConnectionString)"
Write-Host "CSV: $($rows.Count) rows validated ($(@($rows | Where-Object Type -eq 'Sight').Count) sights, $(@($rows | Where-Object Type -eq 'Event').Count) events)"

$conn = New-Object System.Data.SqlClient.SqlConnection($ConnectionString)
$conn.Open()
try {
    function New-Cmd($sql, $tx) { $c = $conn.CreateCommand(); $c.CommandText = $sql; if ($tx) { $c.Transaction = $tx }; $c }

    $exists = New-Cmd "SELECT CASE WHEN OBJECT_ID(N'dbo.Items', N'U') IS NOT NULL AND OBJECT_ID(N'dbo.Categories', N'U') IS NOT NULL AND OBJECT_ID(N'dbo.Sources', N'U') IS NOT NULL THEN 1 ELSE 0 END" $null
    if ($exists.ExecuteScalar() -ne 1) { throw 'Tables not found. Apply migrations first (start the API once or run dotnet ef database update).' }

    if ($DryRun) {
        $count = (New-Cmd 'SELECT COUNT(*) FROM dbo.Items' $null).ExecuteScalar()
        if ($count -gt 0) { Write-Host "DRY RUN: Items has $count rows. A real run would SKIP (nothing written)." }
        else { Write-Host "DRY RUN: Items is empty. A real run would insert $($rows.Count) items." }
        return
    }

    $tx = $conn.BeginTransaction([Data.IsolationLevel]::Serializable)
    try {
        # TABLOCKX holds the lock until commit, so no one can insert between the check and our inserts.
        $count = (New-Cmd 'SELECT COUNT(*) FROM dbo.Items WITH (TABLOCKX, HOLDLOCK)' $tx).ExecuteScalar()
        if ($count -gt 0) {
            $tx.Rollback()
            Write-Host "SKIPPED: Items already has $count rows. Nothing was changed."
            return
        }

        # Categories: reuse by name, insert only the missing ones.
        $catIds = @{}
        foreach ($name in $validCats) {
            $c = New-Cmd 'IF NOT EXISTS (SELECT 1 FROM dbo.Categories WHERE Name = @n) INSERT dbo.Categories (Name) VALUES (@n); SELECT Id FROM dbo.Categories WHERE Name = @n' $tx
            [void]$c.Parameters.AddWithValue('@n', $name)
            $catIds[$name] = [int]$c.ExecuteScalar()
        }

        # Source: reuse by name, insert if missing (Kind 0 = Api).
        $c = New-Cmd 'IF NOT EXISTS (SELECT 1 FROM dbo.Sources WHERE Name = @n) INSERT dbo.Sources (Name, Kind, Attribution, TermsReviewed) VALUES (@n, 0, N''Seed data for development and testing'', 1); SELECT Id FROM dbo.Sources WHERE Name = @n' $tx
        [void]$c.Parameters.AddWithValue('@n', $sourceName)
        $sourceId = [int]$c.ExecuteScalar()

        $insert = New-Cmd @'
INSERT dbo.Items (Type, Title, Description, CategoryId, Location, Address, VenueName, StartsAt, EndsAt, OpeningHours, TimeZoneId,
                  Popularity, SourceId, SourceUrl, SourceExternalId, Status, CreatedAt, UpdatedAt)
VALUES (@Type, @Title, @Description, @CategoryId, geography::Point(@Lat, @Lng, 4326), @Address, @VenueName, @StartsAt, @EndsAt,
        @OpeningHours, @TimeZoneId, @Popularity, @SourceId, @SourceUrl, @ExternalId, @Status, SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET())
'@ $tx
        $p = $insert.Parameters
        function Add-P($name, $type) { [void]$p.Add($name, $type) }
        Add-P '@Type' ([Data.SqlDbType]::NVarChar); Add-P '@Title' ([Data.SqlDbType]::NVarChar); Add-P '@Description' ([Data.SqlDbType]::NVarChar)
        Add-P '@CategoryId' ([Data.SqlDbType]::Int); Add-P '@Lat' ([Data.SqlDbType]::Float); Add-P '@Lng' ([Data.SqlDbType]::Float)
        Add-P '@Address' ([Data.SqlDbType]::NVarChar); Add-P '@VenueName' ([Data.SqlDbType]::NVarChar)
        Add-P '@StartsAt' ([Data.SqlDbType]::DateTimeOffset); Add-P '@EndsAt' ([Data.SqlDbType]::DateTimeOffset)
        Add-P '@OpeningHours' ([Data.SqlDbType]::NVarChar); Add-P '@TimeZoneId' ([Data.SqlDbType]::NVarChar)
        Add-P '@Popularity' ([Data.SqlDbType]::Float); Add-P '@SourceId' ([Data.SqlDbType]::Int)
        Add-P '@SourceUrl' ([Data.SqlDbType]::NVarChar); Add-P '@ExternalId' ([Data.SqlDbType]::NVarChar); Add-P '@Status' ([Data.SqlDbType]::NVarChar)

        function Nz($v) { if ([string]::IsNullOrEmpty($v)) { [DBNull]::Value } else { $v } }
        function Dt($v) { if ($v) { [DateTimeOffset]::Parse($v, $inv, [Globalization.DateTimeStyles]::AssumeUniversal) } else { [DBNull]::Value } }

        $inserted = 0
        foreach ($r in $rows) {
            $p['@Type'].Value = $r.Type; $p['@Title'].Value = $r.Title; $p['@Description'].Value = Nz $r.Description
            $p['@CategoryId'].Value = $catIds[$r.Category]
            $p['@Lat'].Value = [double]::Parse($r.Latitude, $inv); $p['@Lng'].Value = [double]::Parse($r.Longitude, $inv)
            $p['@Address'].Value = Nz $r.Address; $p['@VenueName'].Value = Nz $r.VenueName
            $p['@StartsAt'].Value = Dt $r.StartsAt; $p['@EndsAt'].Value = Dt $r.EndsAt
            $p['@OpeningHours'].Value = Nz $r.OpeningHours; $p['@TimeZoneId'].Value = Nz $r.TimeZoneId
            $p['@Popularity'].Value = [double]::Parse($r.Popularity, $inv); $p['@SourceId'].Value = $sourceId
            $p['@SourceUrl'].Value = Nz $r.SourceUrl; $p['@ExternalId'].Value = Nz $r.SourceExternalId; $p['@Status'].Value = $r.Status
            $inserted += $insert.ExecuteNonQuery()
        }
        $tx.Commit()
        Write-Host "DONE: inserted $inserted items (source '$sourceName', id $sourceId)."
    }
    catch {
        if ($tx.Connection) { try { $tx.Rollback() } catch { } }
        throw
    }
}
finally { $conn.Dispose() }
