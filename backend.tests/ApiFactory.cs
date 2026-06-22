using Backend.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Backend.Tests;

public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private SqliteConnection? _conn;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Jwt:Secret", "test-secret-must-be-at-least-32-characters-long-xxxx");
        builder.UseSetting("Jwt:Issuer", "todo-api-test");
        builder.UseSetting("Jwt:Audience", "todo-app-test");

        builder.ConfigureServices(services =>
        {
            var dbDescriptor = services.Single(d => d.ServiceType == typeof(DbContextOptions<AppDbContext>));
            services.Remove(dbDescriptor);

            _conn = new SqliteConnection("DataSource=:memory:");
            _conn.Open();

            services.AddDbContext<AppDbContext>(o => o.UseSqlite(_conn));
        });

        builder.UseEnvironment("Testing");
    }

    public Task InitializeAsync() => Task.CompletedTask;

    public new async Task DisposeAsync()
    {
        if (_conn is not null) await _conn.DisposeAsync();
        await base.DisposeAsync();
    }
}
