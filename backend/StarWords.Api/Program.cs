using Microsoft.Data.SqlClient;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowLocalFrontend", policy =>
    {
        policy.AllowAnyHeader()
              .AllowAnyMethod()
              .AllowAnyOrigin();
    });
});

var app = builder.Build();

app.UseCors("AllowLocalFrontend");

app.MapGet("/", () => "Star Words API is running.");

app.MapGet("/health/db", async (IConfiguration config) =>
{
    var connectionString = config.GetConnectionString("StarWordsDb");

    try
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();

        var command = new SqlCommand(
            "SELECT COUNT(*) FROM dbo.VocabularyWords;",
            connection
        );

        var wordCount = (int)await command.ExecuteScalarAsync();

        return Results.Ok(new
        {
            database = "connected",
            wordCount = wordCount,
            environment = "Local IIS + SQL Server Express"
        });
    }
    catch (Exception ex)
    {
        return Results.Problem(
            title: "Database connection failed",
            detail: ex.Message
        );
    }
});

app.MapGet("/api/words", async (IConfiguration config) =>
{
    var words = new List<object>();
    var connectionString = config.GetConnectionString("StarWordsDb");

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();

    var command = new SqlCommand(
        """
        SELECT WordId, KoreanWord, EnglishMeaning, Romanization, Category
        FROM dbo.VocabularyWords
        ORDER BY WordId;
        """,
        connection
    );

    await using var reader = await command.ExecuteReaderAsync();

    while (await reader.ReadAsync())
    {
        words.Add(new
        {
            wordId = reader.GetInt32(0),
            koreanWord = reader.GetString(1),
            englishMeaning = reader.GetString(2),
            romanization = reader.IsDBNull(3) ? "" : reader.GetString(3),
            category = reader.IsDBNull(4) ? "" : reader.GetString(4)
        });
    }

    return Results.Ok(words);
});

app.Run();